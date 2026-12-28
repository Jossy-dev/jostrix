import { createSecret } from '@jostrix/runtime';
const ACCESS_TOKEN_COOKIE = 'jostrix_access_token';
const REFRESH_TOKEN_COOKIE = 'jostrix_refresh_token';
const CSRF_COOKIE = 'jostrix_csrf';
const REFRESH_COOKIE_TTL_MS = 1000 * 60 * 60 * 24 * 30;
const ACCESS_COOKIE_TTL_MS = 1000 * 60 * 60;
export function authCookieNames() {
    return {
        accessToken: ACCESS_TOKEN_COOKIE,
        refreshToken: REFRESH_TOKEN_COOKIE,
        csrf: CSRF_COOKIE,
    };
}
export function setAuthCookies(reply, session, secureCookies) {
    const csrfToken = createSecret('jcsrf', 18);
    const refreshExpiresAt = new Date(Date.now() + REFRESH_COOKIE_TTL_MS);
    const accessExpiresAt = session.expiresAt ?? new Date(Date.now() + ACCESS_COOKIE_TTL_MS);
    reply.setCookie(ACCESS_TOKEN_COOKIE, session.accessToken, {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        secure: secureCookies,
        expires: accessExpiresAt,
    });
    reply.setCookie(REFRESH_TOKEN_COOKIE, session.refreshToken, {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        secure: secureCookies,
        expires: refreshExpiresAt,
    });
    reply.setCookie(CSRF_COOKIE, csrfToken, {
        httpOnly: false,
        path: '/',
        sameSite: 'lax',
        secure: secureCookies,
        expires: refreshExpiresAt,
    });
    return { csrfToken };
}
export function clearAuthCookies(reply) {
    reply.clearCookie(ACCESS_TOKEN_COOKIE, { path: '/' });
    reply.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });
    reply.clearCookie(CSRF_COOKIE, { path: '/' });
}
//# sourceMappingURL=auth.js.map