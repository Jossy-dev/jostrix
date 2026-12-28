import sensible from '@fastify/sensible';
import Fastify from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  account: { findUnique: vi.fn(), update: vi.fn() },
  findDatabases: vi.fn(),
  env: { NODE_ENV: 'test', WEB_URL: 'https://jostrix.test' },
  portal: vi.fn(),
  stripe: { current: null as unknown },
}));
vi.mock('@jostrix/db', () => ({
  prisma: { billingAccount: mocks.account, database: { findMany: mocks.findDatabases } },
}));
vi.mock('../../env.js', () => ({ env: mocks.env }));
vi.mock('../../lib/audit.js', () => ({ auditRequest: vi.fn() }));
vi.mock('./webhook.js', () => ({ billingWebhookRoutes: () => Promise.resolve() }));
vi.mock('./stripe.js', () => ({
  priceIdFor: () => 'price_1',
  get stripe() {
    return mocks.stripe.current;
  },
}));

const { billingRoutes } = await import('./routes.js');

async function checkout(planKey: string) {
  const app = Fastify();
  await app.register(sensible);
  app.decorateRequest('authorize', () => ({ organizationId: 'org_1' }) as never);
  await app.register(billingRoutes);
  return app.inject({ method: 'POST', url: '/billing/checkout', payload: { planKey } });
}

describe('POST /billing/checkout', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.stripe.current = null;
    mocks.findDatabases.mockResolvedValue([]);
  });

  it('refuses the plan the workspace already has', async () => {
    mocks.account.findUnique.mockResolvedValue({ planKey: 'usage' });
    expect((await checkout('usage')).statusCode).toBe(409);
    expect(mocks.account.update).not.toHaveBeenCalled();
  });

  it('refuses a plan the current databases do not fit', async () => {
    mocks.account.findUnique.mockResolvedValue({ planKey: 'usage' });
    mocks.findDatabases.mockResolvedValue(['a', 'b', 'c'].map((name) => ({ name, storageUsageMb: 1 })));
    expect((await checkout('free')).statusCode).toBe(409);
    expect(mocks.account.update).not.toHaveBeenCalled();
  });

  it('sends a paying customer to their existing subscription, never to a second one', async () => {
    mocks.account.findUnique.mockResolvedValue({
      planKey: 'fixed',
      stripeCustomerId: 'cus_1',
      stripeSubscriptionId: 'sub_1',
    });
    mocks.portal.mockResolvedValue({ url: 'https://stripe.test/portal' });
    mocks.stripe.current = { billingPortal: { sessions: { create: mocks.portal } } };
    expect((await checkout('free')).json()).toEqual({ mode: 'stripe', checkoutUrl: 'https://stripe.test/portal' });
    expect(mocks.account.update).not.toHaveBeenCalled();
  });
});
