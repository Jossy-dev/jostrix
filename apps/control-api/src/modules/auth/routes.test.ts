import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = {
  user: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
  },
  aPIKey: {
    findFirst: vi.fn(),
  },
  membership: {
    findFirst: vi.fn(),
  },
};

const ensureControlPlaneIdentity = vi.fn();
const exchangeSessionTokens = vi.fn();
const sendPasswordResetEmail = vi.fn();
const signInWithEmailPassword = vi.fn();
const signOutSession = vi.fn();
const signUpWithEmailPassword = vi.fn();
const updatePasswordWithSessionTokens = vi.fn();
const updatePasswordWithRecovery = vi.fn();
const verifyOtpToken = vi.fn();
const refreshSessionFromCookies = vi.fn();
const getUserFromAccessToken = vi.fn();

vi.mock('@jostrix/db', () => ({
  prisma: prismaMock,
}));

vi.mock('../../lib/control-plane-user.js', () => ({
  ensureControlPlaneIdentity,
}));

vi.mock('../../lib/supabase.js', () => ({
  exchangeSessionTokens,
  sendPasswordResetEmail,
  signInWithEmailPassword,
  signOutSession,
  signUpWithEmailPassword,
  updatePasswordWithSessionTokens,
  updatePasswordWithRecovery,
  verifyOtpToken,
  refreshSessionFromCookies,
  getUserFromAccessToken,
  SupabaseAuthServiceError: class SupabaseAuthServiceError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
      super(message);
      this.statusCode = statusCode;
    }
  },
}));

const authUser = {
  id: 'supabase-user-1',
  email: 'owner@example.com',
  emailNormalized: 'owner@example.com',
  name: 'Owner Example',
  organizationName: 'Acme Cache',
  emailVerifiedAt: new Date('2026-04-08T00:00:00.000Z'),
};

const authSession = {
  accessToken: 'access-token-1',
  refreshToken: 'refresh-token-1',
  expiresAt: new Date('2026-04-08T12:00:00.000Z'),
};

const controlPlaneIdentity = {
  user: {
    id: 'user_1',
    email: 'owner@example.com',
    name: 'Owner Example',
    emailVerifiedAt: new Date('2026-04-08T00:00:00.000Z'),
  },
  membership: {
    organizationId: 'org_1',
    role: 'OWNER',
    organization: {
      id: 'org_1',
      name: 'Acme Cache',
    },
  },
  created: true,
};

async function createTestApp() {
  const Fastify = (await import('fastify')).default;
  const cookie = (await import('@fastify/cookie')).default;
  const sensible = (await import('@fastify/sensible')).default;
  const { authPlugin } = await import('../../plugins/auth.js');
  const { authRoutes } = await import('./routes.js');

  const app = Fastify();
  await app.register(cookie as any, {
    secret: process.env.COOKIE_SECRET!,
    hook: 'onRequest',
  });
  await app.register(sensible);
  await app.register(authPlugin);
  await app.register(authRoutes);
  return app;
}

describe('authRoutes', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/jostrix';
    process.env.QUEUE_REDIS_URL = 'redis://127.0.0.1:6379';
    process.env.SUPABASE_URL = 'https://jostrix.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key_12345678901234567890';
    process.env.JWT_SECRET = 'j'.repeat(32);
    process.env.COOKIE_SECRET = 'c'.repeat(32);
    process.env.ENCRYPTION_KEY = 'e'.repeat(16);
    process.env.INTERNAL_API_TOKEN = 'internal-token-123456';
    process.env.WEB_URL = 'http://localhost:3000';
    process.env.CONTROL_API_URL = 'http://localhost:4000';
    process.env.RUNTIME_AGENT_URL = 'https://runtime.jostrix.test';
  });

  afterEach(() => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_PUBLISHABLE_KEY;
  });

  it('creates a Supabase-backed account and sets auth cookies on signup', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    signUpWithEmailPassword.mockResolvedValue({
      user: authUser,
      session: authSession,
    });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);

    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/signup',
      payload: {
        name: 'Owner Example',
        organizationName: 'Acme Cache',
        email: 'owner@example.com',
        password: 'Password12345',
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      needsEmailVerification: false,
      user: {
        email: 'owner@example.com',
        organizationName: 'Acme Cache',
        role: 'owner',
      },
    });
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('jostrix_access_token=access-token-1'),
        expect.stringContaining('jostrix_refresh_token=refresh-token-1'),
        expect.stringContaining('jostrix_csrf='),
      ]),
    );
    expect(signUpWithEmailPassword).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'owner@example.com',
        organizationName: 'Acme Cache',
      }),
    );

    await app.close();
  });

  it('returns a retryable service error when control-plane bootstrap fails after signup', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    signUpWithEmailPassword.mockResolvedValue({
      user: authUser,
      session: authSession,
    });
    ensureControlPlaneIdentity.mockRejectedValue(new Error('billing bootstrap failed'));

    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/signup',
      payload: {
        name: 'Owner Example',
        organizationName: 'Acme Cache',
        email: 'owner@example.com',
        password: 'Password12345',
      },
    });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({
      message:
        'Your auth account was created, but JoStrix could not finish workspace setup. Please sign in again to retry.',
    });

    await app.close();
  });

  it('logs a user in through Supabase and returns the control-plane actor', async () => {
    signInWithEmailPassword.mockResolvedValue({
      user: authUser,
      session: authSession,
    });
    ensureControlPlaneIdentity.mockResolvedValue({
      ...controlPlaneIdentity,
      created: false,
    });

    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: 'owner@example.com',
        password: 'Password12345',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      needsEmailVerification: false,
      user: {
        email: 'owner@example.com',
        name: 'Owner Example',
      },
    });
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('jostrix_access_token=access-token-1'),
        expect.stringContaining('jostrix_refresh_token=refresh-token-1'),
      ]),
    );

    await app.close();
  });

  it('hydrates /me from Supabase session cookies', async () => {
    refreshSessionFromCookies.mockResolvedValue({
      user: authUser,
      session: {
        accessToken: 'rotated-access-token',
        refreshToken: 'rotated-refresh-token',
        expiresAt: authSession.expiresAt,
      },
    });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);
    prismaMock.user.findUniqueOrThrow.mockResolvedValue({
      ...controlPlaneIdentity.user,
      memberships: [controlPlaneIdentity.membership],
    });

    const app = await createTestApp();

    const response = await app.inject({
      method: 'GET',
      url: '/me',
      cookies: {
        jostrix_access_token: authSession.accessToken,
        jostrix_refresh_token: authSession.refreshToken,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      user: {
        email: 'owner@example.com',
        organizationName: 'Acme Cache',
      },
    });
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('jostrix_access_token=rotated-access-token'),
        expect.stringContaining('jostrix_refresh_token=rotated-refresh-token'),
      ]),
    );

    await app.close();
  });

  it('hydrates /me when only a refresh cookie is available and rotates the session', async () => {
    refreshSessionFromCookies.mockResolvedValue({
      user: authUser,
      session: {
        accessToken: 'refresh-only-access-token',
        refreshToken: 'refresh-only-refresh-token',
        expiresAt: authSession.expiresAt,
      },
    });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);
    prismaMock.user.findUniqueOrThrow.mockResolvedValue({
      ...controlPlaneIdentity.user,
      memberships: [controlPlaneIdentity.membership],
    });

    const app = await createTestApp();

    const response = await app.inject({
      method: 'GET',
      url: '/me',
      cookies: {
        jostrix_refresh_token: authSession.refreshToken,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(refreshSessionFromCookies).toHaveBeenCalledWith({
      refreshToken: authSession.refreshToken,
    });
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('jostrix_access_token=refresh-only-access-token'),
        expect.stringContaining('jostrix_refresh_token=refresh-only-refresh-token'),
      ]),
    );

    await app.close();
  });

  it('rejects logout requests without a matching CSRF header', async () => {
    refreshSessionFromCookies.mockResolvedValue({
      user: authUser,
      session: authSession,
    });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);

    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      cookies: {
        jostrix_access_token: authSession.accessToken,
        jostrix_refresh_token: authSession.refreshToken,
        jostrix_csrf: 'csrf-cookie-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(signOutSession).not.toHaveBeenCalled();

    await app.close();
  });

  it('exchanges Supabase redirect tokens into a JoStrix cookie session', async () => {
    exchangeSessionTokens.mockResolvedValue({
      user: authUser,
      session: authSession,
    });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);

    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/session/exchange',
      headers: {
        origin: 'http://localhost:3000',
      },
      payload: {
        accessToken: authSession.accessToken,
        refreshToken: authSession.refreshToken,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      exchanged: true,
      verified: true,
      user: {
        email: 'owner@example.com',
      },
    });
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('jostrix_access_token=access-token-1'),
        expect.stringContaining('jostrix_refresh_token=refresh-token-1'),
      ]),
    );

    await app.close();
  });

  it('resets the password with a Supabase recovery token and refreshes cookies', async () => {
    updatePasswordWithRecovery.mockResolvedValue({
      user: authUser,
      session: authSession,
    });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);

    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/reset-password',
      payload: {
        tokenHash: 'recovery-token-hash',
        type: 'recovery',
        password: 'StrongerPass12345',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      reset: true,
      user: {
        email: 'owner@example.com',
      },
    });
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('jostrix_access_token=access-token-1'),
        expect.stringContaining('jostrix_refresh_token=refresh-token-1'),
      ]),
    );

    await app.close();
  });

  it('resets the password from a Supabase recovery session payload', async () => {
    updatePasswordWithSessionTokens.mockResolvedValue({
      user: authUser,
      session: authSession,
    });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);

    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/reset-password',
      payload: {
        accessToken: authSession.accessToken,
        refreshToken: authSession.refreshToken,
        password: 'StrongerPass12345',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(updatePasswordWithSessionTokens).toHaveBeenCalledWith({
      accessToken: authSession.accessToken,
      refreshToken: authSession.refreshToken,
      password: 'StrongerPass12345',
    });

    await app.close();
  });
});
