import fp from 'fastify-plugin';
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import { hasPermission, scopesAllow, type Permission, type RoleKey } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { sha256 } from '@jostrix/runtime';
import { env } from '../env.js';
import { authCookieNames, clearAuthCookies, setAuthCookies } from '../lib/auth.js';
import { ensureControlPlaneIdentity } from '../lib/control-plane-user.js';
import { isSessionRejected, refreshSession, verifyAccessToken } from '../lib/session.js';
import type { SupabaseAuthUserProfile } from '../lib/supabase.js';

export const apiKeyPrefix = 'jxa_';
export const restTokenPrefix = 'jxrt_';

export interface AuthContext {
  userId: string;
  organizationId: string;
  role: RoleKey;
  authMethod: 'cookie' | 'accessToken' | 'apiKey';
  /** Set only for API keys, which are limited to these scopes. */
  scopes?: string[];
  /** Operates the whole service. Never true for API keys. */
  isAdmin: boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    auth: AuthContext | null;
    /** Returns the caller or rejects with 401. */
    requireAuth: () => AuthContext;
    /** Returns the caller if they hold the permission; also checks CSRF for changes. */
    authorize: (permission: Permission) => AuthContext;
    /** Returns the caller if they operate the service; also checks CSRF for changes. */
    requireAdmin: () => AuthContext;
    assertCsrf: () => void;
  }
}

/** Admin rights need a verified address, otherwise anyone could sign up with an admin's email. */
export function isServiceAdmin(user: Pick<SupabaseAuthUserProfile, 'emailNormalized' | 'emailVerifiedAt'>) {
  return Boolean(user.emailVerifiedAt) && env.ADMIN_EMAILS.includes(user.emailNormalized);
}

const plugin: FastifyPluginAsync = async (app) => {
  const cookies = authCookieNames();

  async function buildUserContext(
    user: SupabaseAuthUserProfile,
    authMethod: 'cookie' | 'accessToken',
  ): Promise<AuthContext> {
    const identity = await ensureControlPlaneIdentity(user);

    return {
      userId: identity.user.id,
      organizationId: identity.membership.organizationId,
      role: identity.membership.role.toLowerCase() as RoleKey,
      authMethod,
      isAdmin: isServiceAdmin(user),
    };
  }

  async function authenticateWithCookies(request: FastifyRequest, reply: FastifyReply) {
    const accessToken = request.cookies[cookies.accessToken];
    const refreshToken = request.cookies[cookies.refreshToken];

    if (accessToken) {
      try {
        return await buildUserContext(await verifyAccessToken(accessToken), 'cookie');
      } catch (error) {
        if (!isSessionRejected(error)) {
          throw error;
        }
      }
    }

    if (refreshToken) {
      try {
        const { user, session } = await refreshSession(refreshToken);
        if (session) {
          setAuthCookies(reply, session, env.NODE_ENV === 'production');
        }
        return await buildUserContext(user, 'cookie');
      } catch (error) {
        if (!isSessionRejected(error)) {
          throw error;
        }
      }
    }

    if (accessToken || refreshToken) {
      clearAuthCookies(reply);
    }
    return null;
  }

  async function authenticateWithApiKey(token: string): Promise<AuthContext | null> {
    const apiKey = await prisma.aPIKey.findFirst({
      where: { secretHash: sha256(token), revokedAt: null, user: { disabledAt: null } },
    });
    if (!apiKey) {
      return null;
    }

    const membership = await prisma.membership.findFirst({
      where: { userId: apiKey.userId, organizationId: apiKey.organizationId },
    });
    if (!membership) {
      return null;
    }

    // Once a minute is precise enough and avoids a write on every request.
    if (!apiKey.lastUsedAt || Date.now() - apiKey.lastUsedAt.getTime() > 60_000) {
      await prisma.aPIKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } });
    }

    return {
      userId: apiKey.userId,
      organizationId: apiKey.organizationId,
      role: membership.role.toLowerCase() as RoleKey,
      authMethod: 'apiKey',
      scopes: apiKey.scopes,
      isAdmin: false,
    };
  }

  async function authenticateWithBearer(token: string) {
    if (token.startsWith(apiKeyPrefix)) {
      return authenticateWithApiKey(token);
    }

    // Database tokens are checked by the REST routes, which know which database they are for.
    if (token.startsWith(restTokenPrefix)) {
      return null;
    }

    try {
      return await buildUserContext(await verifyAccessToken(token), 'accessToken');
    } catch (error) {
      if (isSessionRejected(error)) {
        return null;
      }
      throw error;
    }
  }

  app.decorateRequest('auth', null);
  app.decorateRequest('requireAuth', function requireAuth() {
    if (!this.auth) {
      throw app.httpErrors.unauthorized('Authentication required.');
    }
    return this.auth;
  });
  app.decorateRequest('assertCsrf', function assertCsrf() {
    if (this.auth?.authMethod !== 'cookie' || ['GET', 'HEAD', 'OPTIONS'].includes(this.method)) {
      return;
    }

    const headerToken = this.headers['x-csrf-token'];
    if (!headerToken || headerToken !== this.cookies[cookies.csrf]) {
      throw app.httpErrors.forbidden('Invalid CSRF token.');
    }
  });
  app.decorateRequest('authorize', function authorize(permission) {
    const auth = this.requireAuth();
    this.assertCsrf();

    if (!hasPermission(auth.role, permission)) {
      throw app.httpErrors.forbidden('Your role does not allow this action.');
    }
    if (auth.scopes && !scopesAllow(auth.scopes, permission)) {
      throw app.httpErrors.forbidden('This API key does not have the required scope.');
    }
    return auth;
  });
  app.decorateRequest('requireAdmin', function requireAdmin() {
    const auth = this.requireAuth();
    if (!auth.isAdmin) {
      // Same answer as an unknown route, so the admin area is not advertised.
      throw app.httpErrors.notFound('Route not found.');
    }
    this.assertCsrf();
    return auth;
  });

  app.addHook('preHandler', async (request, reply) => {
    const authorization = request.headers.authorization;

    // An explicit token wins over cookies the browser happens to send along.
    request.auth = authorization?.startsWith('Bearer ')
      ? await authenticateWithBearer(authorization.slice('Bearer '.length))
      : await authenticateWithCookies(request, reply);
  });
};

export const authPlugin = fp(plugin);
