import Stripe from 'stripe';
import type { PlanKey } from '@jostrix/config';
/**
 * Payments need both keys. Without the webhook secret a customer could pay and never get the plan,
 * so checkout stays closed until it is set.
 */
export declare const stripe: Stripe | null;
declare const paidPlans: {
    usage: string | undefined;
    fixed: string | undefined;
};
type PaidPlanKey = keyof typeof paidPlans;
export declare function priceIdFor(planKey: PaidPlanKey): string | undefined;
export declare function planForPrice(priceId: string | undefined): PlanKey | null;
/** Copies the state of one subscription to its workspace. Safe to run again for the same subscription. */
export declare function applySubscription(subscription: Stripe.Subscription): Promise<void>;
export {};
//# sourceMappingURL=stripe.d.ts.map