import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';

const updateMany = vi.fn();
const findFirst = vi.fn();
const createAuditLog = vi.fn();
vi.mock('@jostrix/db', () => ({
  prisma: { billingAccount: { updateMany, findFirst }, auditLog: { create: createAuditLog } },
}));

const webhookSecret = 'whsec_local_test_only';

async function createTestApp(environment: Record<string, string> = {}) {
  vi.resetModules();
  for (const [name, value] of Object.entries({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/jostrix',
    QUEUE_REDIS_URL: 'redis://127.0.0.1:6379',
    SUPABASE_URL: 'https://project.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_1234567890',
    COOKIE_SECRET: 'cookie-secret-with-at-least-32-characters',
    ENCRYPTION_KEY: 'encryption-key-123',
    RUNTIME_AGENT_TOKEN: 'runtime-agent-token-123',
    STRIPE_SECRET_KEY: 'sk_test_local',
    STRIPE_WEBHOOK_SECRET: webhookSecret,
    STRIPE_USAGE_PLAN_PRICE_ID: 'price_usage',
    STRIPE_FIXED_PLAN_PRICE_ID: 'price_fixed',
    ...environment,
  })) {
    vi.stubEnv(name, value);
  }

  const Fastify = (await import('fastify')).default;
  const sensible = (await import('@fastify/sensible')).default;
  const { billingWebhookRoutes } = await import('./webhook.js');
  const { stripe } = await import('./stripe.js');
  const app = Fastify();
  await app.register(sensible);
  await app.register(billingWebhookRoutes);

  const send = (current: object, signedWith = webhookSecret) => {
    if (stripe) {
      vi.spyOn(stripe.subscriptions, 'retrieve').mockResolvedValue(current as never);
    }
    const payload = JSON.stringify({ type: 'customer.subscription.updated', data: { object: { id: 'sub_1' } } });
    const signature = new Stripe('sk_test_local').webhooks.generateTestHeaderString({
      payload,
      secret: signedWith,
    });
    return app.inject({
      method: 'POST',
      url: '/billing/webhook',
      headers: { 'content-type': 'application/json', 'stripe-signature': signature },
      payload,
    });
  };
  return { app, send };
}

const subscription = (status: string, price = 'price_fixed') => ({
  id: 'sub_1',
  status,
  customer: 'cus_1',
  metadata: { organizationId: 'org_1' },
  items: { data: [{ price: { id: price } }] },
});

describe('Stripe webhook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findFirst.mockResolvedValue({ planKey: 'free' });
  });
  afterEach(() => vi.unstubAllEnvs());

  it('gives the workspace the plan it paid for', async () => {
    const { send } = await createTestApp();
    expect((await send(subscription('active'))).statusCode).toBe(200);
    expect(updateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org_1' },
      data: { planKey: 'fixed', stripeSubscriptionId: 'sub_1', stripeCustomerId: 'cus_1' },
    });
  });

  it('returns to the free plan only when the current subscription ends', async () => {
    const { send } = await createTestApp();
    await send(subscription('canceled'));
    expect(updateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org_1', stripeSubscriptionId: 'sub_1' },
      data: { planKey: 'free', stripeSubscriptionId: null },
    });
  });

  it('changes nothing for a wrong signature or an unfinished payment', async () => {
    const { send } = await createTestApp();
    expect((await send(subscription('active'), 'whsec_someone_else')).statusCode).toBe(400);
    expect((await send(subscription('incomplete'))).statusCode).toBe(200);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('reports an unknown price as a failure, so Stripe tries again', async () => {
    const { send } = await createTestApp();
    expect((await send(subscription('active', 'price_other'))).statusCode).toBe(500);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('does not exist while payments are not set up', async () => {
    const { send } = await createTestApp({ STRIPE_SECRET_KEY: '' });
    expect((await send(subscription('active'))).statusCode).toBe(404);
  });
});
