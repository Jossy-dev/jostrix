import Stripe from 'stripe';
import type { PlanKey } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { env } from '../../env.js';
import { writeAuditLog } from '../../lib/audit.js';
import { logger } from '../../lib/logger.js';

/**
 * Payments need both keys. Without the webhook secret a customer could pay and never get the plan,
 * so checkout stays closed until it is set.
 */
export const stripe =
  env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET ? new Stripe(env.STRIPE_SECRET_KEY) : null;

const paidPlans = { usage: env.STRIPE_USAGE_PLAN_PRICE_ID, fixed: env.STRIPE_FIXED_PLAN_PRICE_ID };
type PaidPlanKey = keyof typeof paidPlans;

export function priceIdFor(planKey: PaidPlanKey) {
  return paidPlans[planKey];
}

export function planForPrice(priceId: string | undefined): PlanKey | null {
  const match = (Object.keys(paidPlans) as PaidPlanKey[]).find(
    (planKey) => priceId && paidPlans[planKey] === priceId,
  );
  return match ?? null;
}

function idOf(reference: string | { id: string } | null) {
  return typeof reference === 'string' ? reference : (reference?.id ?? null);
}

/** Stripe keeps retrying a failed payment while a subscription is past due, so access stays until it gives up. */
const activeStatuses: Stripe.Subscription.Status[] = ['active', 'trialing', 'past_due'];

async function changePlan(
  where: { organizationId: string; stripeSubscriptionId?: string },
  data: { planKey: PlanKey; stripeSubscriptionId: string | null; stripeCustomerId?: string | null },
) {
  const current = await prisma.billingAccount.findFirst({ where, select: { planKey: true } });
  if (!current) {
    return;
  }
  await prisma.billingAccount.updateMany({ where, data });
  if (current.planKey !== data.planKey) {
    await writeAuditLog({
      organizationId: where.organizationId,
      action: 'system.plan_changed',
      targetType: 'organization',
      targetId: where.organizationId,
      metadata: { from: current.planKey, to: data.planKey },
    });
  }
}

/** Copies the state of one subscription to its workspace. Safe to run again for the same subscription. */
export async function applySubscription(subscription: Stripe.Subscription) {
  const { organizationId } = subscription.metadata;
  if (!organizationId) {
    logger.warn({ subscriptionId: subscription.id }, 'Stripe subscription belongs to no workspace');
    return;
  }

  if (activeStatuses.includes(subscription.status)) {
    const planKey = planForPrice(subscription.items.data[0]?.price.id);
    if (!planKey) {
      throw new Error(`Subscription ${subscription.id} has a price that no plan uses.`);
    }
    await changePlan(
      { organizationId },
      { planKey, stripeSubscriptionId: subscription.id, stripeCustomerId: idOf(subscription.customer) },
    );
    return;
  }

  if (subscription.status === 'incomplete') {
    return;
  }

  // Only the current subscription may end the plan: an older one can finish after a new one started.
  await changePlan(
    { organizationId, stripeSubscriptionId: subscription.id },
    { planKey: 'free', stripeSubscriptionId: null },
  );
}
