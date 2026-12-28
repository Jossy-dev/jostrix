import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../env.js', () => ({
  env: { SUPABASE_URL: 'http://supabase.test', SUPABASE_PUBLISHABLE_KEY: 'publishable-key' },
}));

const { sendPasswordResetEmail, startPasswordRecovery, updatePassword } = await import('./supabase.js');

const user = { id: 'user-1', email: 'owner@example.com', user_metadata: {}, identities: [] };

function token(expiresInSeconds: number) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, exp })}.c2lnbmF0dXJl`;
}

function answer(status: number, body: object) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' },
  });
}

/** Answers each request to Supabase by its method and path. */
function stubSupabase(routes: Record<string, () => Response>) {
  const fetchMock = vi.fn((url: string | URL | Request, init?: RequestInit) => {
    const { pathname } = new URL(String(url));
    const route = routes[`${init?.method ?? 'GET'} ${pathname}`];
    return Promise.resolve(route ? route() : answer(500, { message: `Unexpected request to ${pathname}` }));
  });
  vi.stubGlobal('fetch', fetchMock);
}

const newPassword = { refreshToken: 'refresh-token', password: 'a-new-password' };

describe('password recovery', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('answers 401 when the link was already used', async () => {
    stubSupabase({
      'POST /auth/v1/verify': () => answer(403, { code: 'otp_expired', message: 'Token has expired or is invalid' }),
    });

    await expect(startPasswordRecovery('used-token-hash')).rejects.toMatchObject({
      statusCode: 401,
      message: 'This reset link has expired or was already used.',
    });
  });

  it('answers 401 when the session behind the link is over', async () => {
    stubSupabase({
      'POST /auth/v1/token': () => answer(400, { code: 'refresh_token_not_found', message: 'Invalid Refresh Token' }),
    });

    await expect(updatePassword({ ...newPassword, accessToken: token(-60) })).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it('does not blame the link when the sign-in service is down', async () => {
    stubSupabase({ 'POST /auth/v1/verify': () => answer(503, { message: 'Unavailable' }) });

    await expect(startPasswordRecovery('good-token-hash')).rejects.toMatchObject({ statusCode: 503 });
  });

  it('explains a rejected password and keeps the session usable', async () => {
    let updates = 0;
    stubSupabase({
      'GET /auth/v1/user': () => answer(200, user),
      'PUT /auth/v1/user': () => {
        updates += 1;
        return updates === 1 ? answer(422, { code: 'same_password', message: 'Same password' }) : answer(200, user);
      },
    });
    const input = { ...newPassword, accessToken: token(3_600) };

    await expect(updatePassword(input)).rejects.toMatchObject({
      statusCode: 422,
      message: 'This is already your password. Choose a different one.',
    });
    await expect(updatePassword(input)).resolves.toMatchObject({ user: { email: user.email } });
  });

  it('explains the wait between two reset emails', async () => {
    stubSupabase({
      'POST /auth/v1/recover': () => answer(429, { code: 'over_email_send_rate_limit', message: 'Rate limit' }),
    });

    await expect(
      sendPasswordResetEmail({ email: user.email, redirectTo: 'http://web.test/reset-password' }),
    ).rejects.toMatchObject({ statusCode: 429, message: expect.stringContaining('Wait a minute') });
  });
});
