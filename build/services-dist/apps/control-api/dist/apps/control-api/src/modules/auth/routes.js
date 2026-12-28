import { z } from 'zod';
import { prisma } from '@jostrix/db';
import { hasPermission } from '@jostrix/config';
import { clearAuthCookies, authCookieNames, setAuthCookies } from '../../lib/auth.js';
import { ensureControlPlaneIdentity } from '../../lib/control-plane-user.js';
import { forgetAccessToken } from '../../lib/session.js';
import { serializeAuthUser } from '../../lib/serializers.js';
import { exchangeSessionTokens, resendVerificationEmail, sendPasswordResetEmail, signInWithEmailPassword, signOutSession, signUpWithEmailPassword, startPasswordRecovery, updatePassword, verifyOtpToken, } from '../../lib/supabase.js';
import { env } from '../../env.js';
import { isServiceAdmin } from '../../plugins/auth.js';
const signupSchema = z.object({
    name: z.string().min(2).max(64),
    email: z.string().email(),
    password: z.string().min(10).max(128),
    organizationName: z.string().min(2).max(72).optional(),
});
// Only new passwords have a minimum length: an older, shorter one must still open the account.
const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(128),
});
const verifyEmailSchema = z
    .object({
    tokenHash: z.string().min(10).optional(),
    token: z.string().min(10).optional(),
    type: z.string().default('signup'),
})
    .refine((value) => Boolean(value.tokenHash ?? value.token), {
    message: 'A verification token is required.',
    path: ['tokenHash'],
});
const emailSchema = z.object({
    email: z.string().email(),
});
const startRecoverySchema = z.object({
    tokenHash: z.string().min(10),
});
const resetPasswordSchema = z.object({
    accessToken: z.string().min(10),
    refreshToken: z.string().min(10),
    password: z.string().min(10).max(128),
});
const exchangeSessionSchema = z.object({
    accessToken: z.string().min(10),
    refreshToken: z.string().min(10),
});
function assertTrustedOrigin(request) {
    const origin = request.headers.origin;
    if (!origin) {
        return;
    }
    const trustedOrigin = new URL(env.WEB_URL).origin;
    if (origin !== trustedOrigin) {
        throw new Error('Cross-origin authentication exchange is not allowed.');
    }
}
function getTokenHash(input) {
    return input.tokenHash ?? input.token;
}
function buildWebUrl(pathname) {
    return new URL(pathname, env.WEB_URL).toString();
}
function shouldUseSecureCookies() {
    return env.NODE_ENV === 'production';
}
/** Slows down password guessing and email flooding without affecting real users. */
const authRateLimit = { rateLimit: { max: 10, timeWindow: '1 minute' } };
export const authRoutes = async (app) => {
    app.post('/auth/signup', { config: authRateLimit, schema: { tags: ['auth'], summary: 'Create a new JoStrix account' } }, async (request, reply) => {
        const input = signupSchema.parse(request.body);
        const emailNormalized = input.email.trim().toLowerCase();
        const existing = await prisma.user.findUnique({
            where: { emailNormalized },
            select: { id: true },
        });
        if (existing) {
            throw app.httpErrors.conflict('An account with that email already exists.');
        }
        const authResult = await signUpWithEmailPassword({
            email: input.email,
            password: input.password,
            name: input.name,
            organizationName: input.organizationName,
            emailRedirectTo: buildWebUrl('/verify-email'),
        });
        try {
            const identity = await ensureControlPlaneIdentity(authResult.user, {
                desiredOrganizationName: input.organizationName,
                markLogin: Boolean(authResult.session),
            });
            if (authResult.session) {
                setAuthCookies(reply, authResult.session, shouldUseSecureCookies());
            }
            return reply.code(201).send({
                user: serializeAuthUser(identity.user, identity.membership, { isAdmin: isServiceAdmin(authResult.user) }),
                needsEmailVerification: !authResult.user.emailVerifiedAt && !authResult.session,
            });
        }
        catch (error) {
            request.log.error({
                error,
                supabaseAuthUserId: authResult.user.id,
                email: authResult.user.email,
            }, 'Supabase signup succeeded, but JoStrix could not finish control-plane identity setup.');
            throw app.httpErrors.createError(503, 'Your account was created, but its workspace was not. Sign in to finish.', { expose: true });
        }
    });
    app.post('/auth/login', { config: authRateLimit, schema: { tags: ['auth'], summary: 'Authenticate a user and issue a session' } }, async (_request, reply) => {
        const input = loginSchema.parse(_request.body);
        const authResult = await signInWithEmailPassword(input);
        const identity = await ensureControlPlaneIdentity(authResult.user, {
            desiredOrganizationName: authResult.user.organizationName,
            markLogin: true,
        });
        if (authResult.session) {
            setAuthCookies(reply, authResult.session, shouldUseSecureCookies());
        }
        return {
            user: serializeAuthUser(identity.user, identity.membership, { isAdmin: isServiceAdmin(authResult.user) }),
            needsEmailVerification: !authResult.user.emailVerifiedAt,
        };
    });
    app.post('/auth/logout', { schema: { tags: ['auth'], summary: 'Revoke the active session' } }, async (request, reply) => {
        request.requireAuth();
        request.assertCsrf();
        const cookies = authCookieNames();
        const accessToken = request.cookies[cookies.accessToken];
        const refreshToken = request.cookies[cookies.refreshToken];
        if (accessToken) {
            forgetAccessToken(accessToken);
        }
        if (accessToken && refreshToken) {
            try {
                await signOutSession({ accessToken, refreshToken });
            }
            catch (error) {
                request.log.warn(error);
            }
        }
        clearAuthCookies(reply);
        return reply.code(204).send();
    });
    app.post('/auth/session/exchange', { schema: { tags: ['auth'], summary: 'Exchange Supabase redirect tokens for a JoStrix cookie session' } }, async (request, reply) => {
        try {
            assertTrustedOrigin(request);
        }
        catch (error) {
            throw app.httpErrors.forbidden(error instanceof Error ? error.message : 'Invalid origin.');
        }
        const input = exchangeSessionSchema.parse(request.body);
        const authResult = await exchangeSessionTokens(input);
        const identity = await ensureControlPlaneIdentity(authResult.user, {
            desiredOrganizationName: authResult.user.organizationName,
            markLogin: true,
        });
        if (authResult.session) {
            setAuthCookies(reply, authResult.session, shouldUseSecureCookies());
        }
        return {
            exchanged: true,
            verified: Boolean(authResult.user.emailVerifiedAt),
            user: serializeAuthUser(identity.user, identity.membership, { isAdmin: isServiceAdmin(authResult.user) }),
        };
    });
    app.post('/auth/verify-email', { config: authRateLimit, schema: { tags: ['auth'], summary: 'Verify an email address using a Supabase email link' } }, async (request, reply) => {
        const input = verifyEmailSchema.parse(request.body);
        const authResult = await verifyOtpToken({
            tokenHash: getTokenHash(input),
            type: input.type,
        });
        const identity = await ensureControlPlaneIdentity(authResult.user, {
            desiredOrganizationName: authResult.user.organizationName,
            markLogin: Boolean(authResult.session),
        });
        if (authResult.session) {
            setAuthCookies(reply, authResult.session, shouldUseSecureCookies());
        }
        return {
            user: serializeAuthUser(identity.user, identity.membership, { isAdmin: isServiceAdmin(authResult.user) }),
            verified: true,
        };
    });
    app.post('/auth/forgot-password', { config: authRateLimit, schema: { tags: ['auth'], summary: 'Issue a password reset link' } }, async (request) => {
        const input = emailSchema.parse(request.body);
        await sendPasswordResetEmail({
            email: input.email,
            redirectTo: buildWebUrl('/reset-password'),
        });
        return {
            sent: true,
        };
    });
    app.post('/auth/resend-verification', { config: authRateLimit, schema: { tags: ['auth'], summary: 'Send the email verification link again' } }, async (request) => {
        const input = emailSchema.parse(request.body);
        await resendVerificationEmail({
            email: input.email,
            redirectTo: buildWebUrl('/verify-email'),
        });
        return {
            sent: true,
        };
    });
    app.post('/auth/recovery-session', { config: authRateLimit, schema: { tags: ['auth'], summary: 'Open the session that a password reset link stands for' } }, async (request) => {
        const input = startRecoverySchema.parse(request.body);
        const { accessToken, refreshToken } = await startPasswordRecovery(input.tokenHash);
        return { accessToken, refreshToken };
    });
    app.post('/auth/reset-password', { config: authRateLimit, schema: { tags: ['auth'], summary: 'Set a new password using the session from a reset link' } }, async (request, reply) => {
        const input = resetPasswordSchema.parse(request.body);
        const authResult = await updatePassword(input);
        const identity = await ensureControlPlaneIdentity(authResult.user, {
            desiredOrganizationName: authResult.user.organizationName,
            markLogin: Boolean(authResult.session),
        });
        if (authResult.session) {
            setAuthCookies(reply, authResult.session, shouldUseSecureCookies());
        }
        return {
            reset: true,
            user: serializeAuthUser(identity.user, identity.membership, { isAdmin: isServiceAdmin(authResult.user) }),
        };
    });
    app.get('/me', { schema: { tags: ['auth'], summary: 'Return the active authenticated actor' } }, async (request) => {
        const auth = request.requireAuth();
        const user = await prisma.user.findUniqueOrThrow({
            where: { id: auth.userId },
            include: {
                memberships: {
                    where: {
                        organizationId: auth.organizationId,
                    },
                    include: { organization: true },
                    take: 1,
                },
            },
        });
        const membership = user.memberships[0];
        if (!membership) {
            throw app.httpErrors.forbidden('Membership missing.');
        }
        return {
            user: serializeAuthUser(user, membership, { isAdmin: auth.isAdmin }),
            permissions: Object.entries({
                'project:write': hasPermission(auth.role, 'project:write'),
                'database:write': hasPermission(auth.role, 'database:write'),
                'billing:write': hasPermission(auth.role, 'billing:write'),
            }),
        };
    });
};
//# sourceMappingURL=routes.js.map