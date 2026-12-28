import type { FastifyReply } from 'fastify';
export interface AuthSessionCookies {
    accessToken: string;
    refreshToken: string;
    expiresAt?: Date | null;
}
export declare function authCookieNames(): {
    accessToken: string;
    refreshToken: string;
    csrf: string;
};
export declare function setAuthCookies(reply: FastifyReply, session: AuthSessionCookies, secureCookies: boolean): {
    csrfToken: string;
};
export declare function clearAuthCookies(reply: FastifyReply): void;
//# sourceMappingURL=auth.d.ts.map