import { z } from 'zod';
import { estimateUsageInvoice, planCatalog, resolvePlan, usagePeriodStart } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { env } from '../../env.js';
import { auditRequest } from '../../lib/audit.js';
import { explainPlanMisfit } from './plan-fit.js';
import { priceIdFor, stripe } from './stripe.js';
import { billingWebhookRoutes } from './webhook.js';
const checkoutSchema = z.object({
    planKey: z.enum(['free', 'usage', 'fixed', 'enterprise']),
});
const canTestPlans = env.NODE_ENV !== 'production';
export const billingRoutes = async (app) => {
    await app.register(billingWebhookRoutes);
    app.get('/billing/plans', { schema: { tags: ['billing'], summary: 'List pricing plans' } }, async () => {
        return {
            items: Object.values(planCatalog),
        };
    });
    app.get('/billing/summary', { schema: { tags: ['billing'], summary: 'Get billing summary for the active organization' } }, async (request) => {
        const auth = request.authorize('billing:read');
        const billingAccount = await prisma.billingAccount.findUnique({
            where: { organizationId: auth.organizationId },
        });
        const databases = await prisma.database.findMany({
            where: {
                organizationId: auth.organizationId,
                // Databases deleted this month still count towards this month's usage.
                OR: [{ deletedAt: null }, { usagePeriodStart: { gte: usagePeriodStart() } }],
            },
            select: {
                deletedAt: true,
                usagePeriodStart: true,
                commandCountMonth: true,
                storageUsageMb: true,
            },
        });
        // Counters from last month are about to be reset by the worker and must not be billed again.
        const totalCommands = databases
            .filter((item) => item.usagePeriodStart >= usagePeriodStart())
            .reduce((sum, item) => sum + item.commandCountMonth, 0);
        const totalStorageMb = databases.reduce((sum, item) => sum + (item.deletedAt ? 0 : item.storageUsageMb), 0);
        const plan = resolvePlan(billingAccount?.planKey);
        const estimate = estimateUsageInvoice(plan.key, totalCommands, Math.ceil(totalStorageMb));
        const invoices = billingAccount
            ? await prisma.invoice.findMany({
                where: {
                    billingAccountId: billingAccount.id,
                },
                include: {
                    lineItems: true,
                },
                orderBy: { createdAt: 'desc' },
                take: 6,
            })
            : [];
        return {
            currentPlan: plan,
            /** False means paid plans are arranged through the contact form. */
            canChangePlanOnline: Boolean(stripe) || canTestPlans,
            hasSubscription: Boolean(billingAccount?.stripeSubscriptionId),
            estimate,
            usage: {
                totalCommands,
                totalStorageMb: Number(totalStorageMb.toFixed(2)),
            },
            invoices: invoices.map((invoice) => ({
                id: invoice.id,
                status: invoice.status,
                totalUsd: invoice.totalUsd,
                periodStart: invoice.periodStart.toISOString(),
                periodEnd: invoice.periodEnd.toISOString(),
                createdAt: invoice.createdAt.toISOString(),
                lineItems: invoice.lineItems.map((item) => ({
                    id: item.id,
                    description: item.description,
                    amountUsd: item.amountUsd,
                    quantity: item.quantity,
                })),
            })),
        };
    });
    app.post('/billing/checkout', { schema: { tags: ['billing'], summary: 'Change the plan, or open the payment page for it' } }, async (request) => {
        const auth = request.authorize('billing:write');
        const { planKey } = checkoutSchema.parse(request.body);
        const [billingAccount, databases] = await Promise.all([
            prisma.billingAccount.findUnique({ where: { organizationId: auth.organizationId } }),
            prisma.database.findMany({
                where: { organizationId: auth.organizationId, deletedAt: null, status: { not: 'DELETING' } },
                select: { name: true, storageUsageMb: true },
            }),
        ]);
        if (planKey === 'enterprise') {
            return { mode: 'contact', checkoutUrl: `${env.WEB_URL}/contact` };
        }
        if (resolvePlan(billingAccount?.planKey).key === planKey) {
            throw app.httpErrors.conflict(`You are already on the ${planCatalog[planKey].name} plan.`);
        }
        const misfit = explainPlanMisfit(planCatalog[planKey], databases);
        if (misfit) {
            throw app.httpErrors.conflict(misfit);
        }
        // A second checkout would start a second subscription, so an existing one is changed or cancelled here.
        if (stripe && billingAccount?.stripeSubscriptionId && billingAccount.stripeCustomerId) {
            const portal = await stripe.billingPortal.sessions.create({
                customer: billingAccount.stripeCustomerId,
                return_url: `${env.WEB_URL}/app/billing`,
            });
            return { mode: 'stripe', checkoutUrl: portal.url };
        }
        if (planKey === 'free' || (!stripe && canTestPlans)) {
            await prisma.billingAccount.update({
                where: { organizationId: auth.organizationId },
                data: { planKey },
            });
            await auditRequest(request, {
                action: 'billing.plan_changed',
                targetType: 'organization',
                targetId: auth.organizationId,
                metadata: { from: billingAccount?.planKey, to: planKey },
            });
            return { mode: 'applied', checkoutUrl: null };
        }
        const priceId = priceIdFor(planKey);
        if (!stripe || !priceId) {
            throw app.httpErrors.conflict('This plan cannot be bought online yet. Contact us to switch.');
        }
        const metadata = { organizationId: auth.organizationId };
        const session = await stripe.checkout.sessions.create({
            mode: 'subscription',
            success_url: `${env.WEB_URL}/app/billing?checkout=success`,
            cancel_url: `${env.WEB_URL}/app/billing?checkout=cancelled`,
            line_items: [{ price: priceId, quantity: 1 }],
            ...(billingAccount?.stripeCustomerId
                ? { customer: billingAccount.stripeCustomerId }
                : billingAccount?.billingEmail
                    ? { customer_email: billingAccount.billingEmail }
                    : {}),
            metadata,
            subscription_data: { metadata },
        });
        return { mode: 'stripe', checkoutUrl: session.url };
    });
    app.post('/billing/portal', { schema: { tags: ['billing'], summary: 'Open the page for invoices, cards and cancellation' } }, async (request) => {
        const auth = request.authorize('billing:write');
        const billingAccount = await prisma.billingAccount.findUnique({
            where: { organizationId: auth.organizationId },
        });
        if (!stripe || !billingAccount?.stripeCustomerId) {
            throw app.httpErrors.conflict('There is no subscription to manage.');
        }
        const portal = await stripe.billingPortal.sessions.create({
            customer: billingAccount.stripeCustomerId,
            return_url: `${env.WEB_URL}/app/billing`,
        });
        return { url: portal.url };
    });
};
//# sourceMappingURL=routes.js.map