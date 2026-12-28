import cookie from '@fastify/cookie';
import sensible from '@fastify/sensible';
import Fastify from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ updateUser: vi.fn(), updateOrganization: vi.fn(), updateUserName: vi.fn() }));
vi.mock('@jostrix/db', () => ({
  prisma: { user: { update: mocks.updateUser }, organization: { update: mocks.updateOrganization } },
}));
vi.mock('../../lib/audit.js', () => ({ auditRequest: vi.fn() }));
vi.mock('../../lib/auth.js', () => ({ authCookieNames: () => ({ accessToken: 'access', refreshToken: 'refresh' }) }));
vi.mock('../../lib/session.js', () => ({ forgetAccessToken: vi.fn(), refreshSession: vi.fn() }));
vi.mock('../../lib/supabase.js', () => ({ updateUserName: mocks.updateUserName }));

const { accountRoutes } = await import('./routes.js');

async function patch(url: string, name: string, authMethod = 'cookie') {
  const auth = { userId: 'user_1', organizationId: 'org_1', authMethod };
  const app = Fastify();
  await app.register(sensible);
  await app.register(cookie);
  app.decorateRequest('requireAuth', () => auth as never);
  app.decorateRequest('authorize', () => auth as never);
  app.decorateRequest('assertCsrf', () => undefined);
  await app.register(accountRoutes);
  return app.inject({ method: 'PATCH', url, payload: { name }, cookies: { access: 'a', refresh: 'r' } });
}

describe('account changes', () => {
  beforeEach(() => vi.resetAllMocks());

  it('changes the name at the sign-in service first', async () => {
    mocks.updateUserName.mockRejectedValueOnce(new Error('down'));
    expect((await patch('/me', 'Grace')).statusCode).toBe(500);
    expect(mocks.updateUser).not.toHaveBeenCalled();

    expect((await patch('/me', ' Grace ')).json()).toEqual({ name: 'Grace' });
    expect(mocks.updateUserName).toHaveBeenLastCalledWith({ accessToken: 'a', refreshToken: 'r', name: 'Grace' });
  });

  it('does not let an API key change a name', async () => {
    expect((await patch('/me', 'Grace', 'apiKey')).statusCode).toBe(403);
  });

  it('renames only the workspace of the caller', async () => {
    await patch('/workspace', 'Acme');
    expect(mocks.updateOrganization).toHaveBeenCalledWith({ where: { id: 'org_1' }, data: { name: 'Acme' } });
  });
});
