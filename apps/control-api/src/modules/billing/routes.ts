import type { FastifyPluginAsync } from 'fastify';
import Stripe from 'stripe';
import { z } from 'zod';
import { estimateUsageInvoice, planCatalog } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { env } from '../../env.js';

const checkoutSchema = z.object({
  planKey: z.enum(['free', 'usage', 'fixed', 'enterprise']),
});

function maybeStripe() {
  return env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;
}

export const billingRoutes: FastifyPluginAsync = async (app) => {
  app.get('/billing/plans', { schema: { tags: ['billing'], summary: 'List pricing plans' } }, async () => {
    return {
      items: Object.values(planCatalog),
    };
  });

  app.get('/billing/summary', { schema: { tags: ['billing'], summary: 'Get billing summary for the active organization' } }, async (request) => {
    const auth = await request.requireAuth();
    const billingAccount = await prisma.billingAccount.findUnique({
      where: { organizationId: auth.organizationId },
    });
    const databases = await prisma.database.findMany({
      where: {
        organizationId: auth.organizationId,
        deletedAt: null,
      },
      select: {
        commandCountMonth: true,
        storageUsageMb: true,
      },
    });

    const totalCommands = databases.reduce((sum, item) => sum + item.commandCountMonth, 0);
    const totalStorageMb = databases.reduce((sum, item) => sum + item.storageUsageMb, 0);
    const planKey = (billingAccount?.planKey ?? 'free') as keyof typeof planCatalog;
    const estimate = estimateUsageInvoice(planKey, totalCommands, Math.ceil(totalStorageMb));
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
      currentPlan: planCatalog[planKey],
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

  app.post('/billing/checkout', { schema: { tags: ['billing'], summary: 'Create a checkout session for a plan change' } }, async (request) => {
    const auth = await request.requireAuth();
    request.assertCsrf();
    const input = checkoutSchema.parse(request.body);
    const stripe = maybeStripe();
    const billingAccount = await prisma.billingAccount.findUnique({
      where: { organizationId: auth.organizationId },
    });

    if (input.planKey === 'enterprise') {
      return {
        contactSales: true,
        url: `${env.WEB_URL}/contact-sales`,
      };
    }

    if (!stripe) {
      await prisma.billingAccount.update({
        where: { organizationId: auth.organizationId },
        data: { planKey: input.planKey },
      });

      return {
        mode: 'mock',
        checkoutUrl: `${env.WEB_URL}/app/billing?checkout=mock&plan=${input.planKey}`,
      };
    }

    const priceId =
      input.planKey === 'usage'
        ? env.STRIPE_USAGE_PLAN_PRICE_ID
        : input.planKey === 'fixed'
          ? env.STRIPE_FIXED_PLAN_PRICE_ID
          : env.STRIPE_FREE_PLAN_PRICE_ID;

    if (!priceId) {
      throw app.httpErrors.conflict('Stripe price ID is missing for the selected plan.');
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      success_url: `${env.WEB_URL}/app/billing?checkout=success`,
      cancel_url: `${env.WEB_URL}/app/billing?checkout=cancelled`,
      line_items: [{ price: priceId, quantity: 1 }],
      ...(billingAccount?.stripeCustomerId ? { customer: billingAccount.stripeCustomerId } : {}),
      metadata: {
        organizationId: auth.organizationId,
        planKey: input.planKey,
      },
    });

    return {
      mode: 'stripe',
      checkoutUrl: session.url,
    };
  });
};
