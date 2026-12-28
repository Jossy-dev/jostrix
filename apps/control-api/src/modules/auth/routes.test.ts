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
const resendVerificationEmail = vi.fn();
const startPasswordRecovery = vi.fn();
const updatePassword = vi.fn();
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
  resendVerificationEmail,
  startPasswordRecovery,
  updatePassword,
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
  await app.register(cookie, {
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
    vi.resetAllMocks();

    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/jostrix';
    process.env.QUEUE_REDIS_URL = 'redis://127.0.0.1:6379';
    process.env.SUPABASE_URL = 'https://jostrix.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key_12345678901234567890';
    process.env.COOKIE_SECRET = 'c'.repeat(32);
    process.env.ENCRYPTION_KEY = 'e'.repeat(16);
    process.env.INTERNAL_API_TOKEN = 'internal-token-123456';
    process.env.ADMIN_EMAILS = 'owner@example.com';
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
        'Your account was created, but its workspace was not. Sign in to finish.',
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

  it('uses a valid access token without spending the refresh token', async () => {
    getUserFromAccessToken.mockResolvedValue(authUser);
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);
    prismaMock.user.findUniqueOrThrow.mockResolvedValue({
      ...controlPlaneIdentity.user,
      memberships: [controlPlaneIdentity.membership],
    });
    const app = await createTestApp();
    const cookies = {
      jostrix_access_token: authSession.accessToken,
      jostrix_refresh_token: authSession.refreshToken,
    };

    const first = await app.inject({ method: 'GET', url: '/me', cookies });
    await app.inject({ method: 'GET', url: '/me', cookies });

    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({ user: { isAdmin: true } });
    expect(refreshSessionFromCookies).not.toHaveBeenCalled();
    expect(getUserFromAccessToken).toHaveBeenCalledTimes(1);
    await app.close();
  });

  it('keeps the session when Supabase is unreachable', async () => {
    getUserFromAccessToken.mockRejectedValue(new Error('network down'));
    const app = await createTestApp();

    const response = await app.inject({
      method: 'GET',
      url: '/me',
      cookies: {
        jostrix_access_token: authSession.accessToken,
        jostrix_refresh_token: authSession.refreshToken,
      },
    });

    expect(response.statusCode).toBe(500);
    expect(response.headers['set-cookie']).toBeUndefined();
    await app.close();
  });

  it('shares one refresh between requests that arrive together', async () => {
    refreshSessionFromCookies.mockResolvedValue({ user: authUser, session: authSession });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);
    prismaMock.user.findUniqueOrThrow.mockResolvedValue({
      ...controlPlaneIdentity.user,
      memberships: [controlPlaneIdentity.membership],
    });
    const app = await createTestApp();
    const request = () =>
      app.inject({ method: 'GET', url: '/me', cookies: { jostrix_refresh_token: 'single-use' } });

    const responses = await Promise.all([request(), request(), request()]);

    expect(responses.map((response) => response.statusCode)).toEqual([200, 200, 200]);
    expect(refreshSessionFromCookies).toHaveBeenCalledTimes(1);
    await app.close();
  });

  it('rejects a disabled user', async () => {
    getUserFromAccessToken.mockResolvedValue(authUser);
    ensureControlPlaneIdentity.mockRejectedValue(Object.assign(new Error('Disabled'), { statusCode: 423 }));
    const app = await createTestApp();

    const response = await app.inject({
      method: 'GET',
      url: '/me',
      cookies: { jostrix_access_token: authSession.accessToken },
    });

    expect(response.statusCode).toBe(423);
    await app.close();
  });

  it('refreshes an expired access token and stores the new cookies', async () => {
    const { SupabaseAuthServiceError } = await import('../../lib/supabase.js');
    getUserFromAccessToken.mockRejectedValue(new SupabaseAuthServiceError('expired', 401));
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
    getUserFromAccessToken.mockResolvedValue(authUser);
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

  it('opens the session behind a reset link without signing anyone in', async () => {
    startPasswordRecovery.mockResolvedValue(authSession);
    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/recovery-session',
      payload: { tokenHash: 'recovery-token-hash' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      accessToken: authSession.accessToken,
      refreshToken: authSession.refreshToken,
    });
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(startPasswordRecovery).toHaveBeenCalledWith('recovery-token-hash');
    await app.close();
  });

  it('saves the new password and signs the user in', async () => {
    updatePassword.mockResolvedValue({ user: authUser, session: authSession });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);
    const app = await createTestApp();
    const payload = {
      accessToken: authSession.accessToken,
      refreshToken: authSession.refreshToken,
      password: 'StrongerPass12345',
    };

    const response = await app.inject({ method: 'POST', url: '/auth/reset-password', payload });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ reset: true, user: { email: 'owner@example.com' } });
    expect(updatePassword).toHaveBeenCalledWith(payload);
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('jostrix_access_token=access-token-1'),
        expect.stringContaining('jostrix_refresh_token=refresh-token-1'),
      ]),
    );
    await app.close();
  });

  it('sends the verification link again, back to the right page', async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/resend-verification',
      payload: { email: 'owner@example.com' },
    });

    expect(response.statusCode).toBe(200);
    expect(resendVerificationEmail).toHaveBeenCalledWith({
      email: 'owner@example.com',
      redirectTo: 'http://localhost:3000/verify-email',
    });
    await app.close();
  });

  it('lets an account with a short, older password sign in', async () => {
    signInWithEmailPassword.mockResolvedValue({ user: authUser, session: authSession });
    ensureControlPlaneIdentity.mockResolvedValue(controlPlaneIdentity);
    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'owner@example.com', password: 'short1' },
    });

    expect(response.statusCode).toBe(200);
    await app.close();
  });
});
