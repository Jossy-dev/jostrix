import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import { prisma } from '@jostrix/db';
import { sha256 } from '@jostrix/runtime';
import type { RoleKey } from '@jostrix/config';
import { clearAuthCookies, authCookieNames, setAuthCookies } from '../lib/auth.js';
import { ensureControlPlaneIdentity } from '../lib/control-plane-user.js';
import { getUserFromAccessToken, refreshSessionFromCookies } from '../lib/supabase.js';
import { env } from '../env.js';

export type AuthContext = {
  userId: string;
  organizationId: string;
  role: RoleKey;
  authMethod: 'cookie' | 'accessToken' | 'apiKey';
  apiKeyId?: string;
};

declare module 'fastify' {
  interface FastifyRequest {
    auth: AuthContext | null;
    requireAuth: () => Promise<AuthContext>;
    assertCsrf: () => void;
  }
}

function membershipRoleToKey(role: string): RoleKey {
  return role.toLowerCase() as RoleKey;
}

function useSecureCookies() {
  return env.NODE_ENV === 'production';
}

export const authPlugin: FastifyPluginAsync = fp(async (app) => {
  const cookies = authCookieNames();

  app.decorateRequest('auth', null);
  app.decorateRequest('requireAuth', async function requireAuth() {
    if (!this.auth) {
      throw app.httpErrors.unauthorized('Authentication required.');
    }

    return this.auth;
  });
  app.decorateRequest('assertCsrf', function assertCsrf() {
    if (!this.auth || this.auth.authMethod !== 'cookie') {
      return;
    }

    if (['GET', 'HEAD', 'OPTIONS'].includes(this.method)) {
      return;
    }

    const headerToken = this.headers['x-csrf-token'];
    const cookieToken = this.cookies[cookies.csrf];

    if (!headerToken || headerToken !== cookieToken) {
      throw app.httpErrors.forbidden('Invalid CSRF token.');
    }
  });

  app.addHook('preHandler', async (request, reply) => {
    const accessToken = request.cookies[cookies.accessToken];
    const refreshToken = request.cookies[cookies.refreshToken];

    if (refreshToken) {
      try {
        const authResult = await refreshSessionFromCookies({
          refreshToken,
          ...(accessToken ? { accessToken } : {}),
        });
        const identity = await ensureControlPlaneIdentity(authResult.user);

        if (
          authResult.session &&
          (authResult.session.accessToken !== accessToken ||
            authResult.session.refreshToken !== refreshToken)
        ) {
          setAuthCookies(reply, authResult.session, useSecureCookies());
        }

        request.auth = {
          userId: identity.user.id,
          organizationId: identity.membership.organizationId,
          role: membershipRoleToKey(identity.membership.role),
          authMethod: 'cookie',
        };
        return;
      } catch (error) {
        request.log.warn(error);
        clearAuthCookies(reply);
      }
    }

    if (accessToken) {
      try {
        const authUser = await getUserFromAccessToken(accessToken);
        const identity = await ensureControlPlaneIdentity(authUser);

        request.auth = {
          userId: identity.user.id,
          organizationId: identity.membership.organizationId,
          role: membershipRoleToKey(identity.membership.role),
          authMethod: 'cookie',
        };
        return;
      } catch (error) {
        request.log.warn(error);
        clearAuthCookies(reply);
      }
    }

    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      request.auth = null;
      return;
    }

    const rawToken = authorization.slice('Bearer '.length);
    const apiKey = await prisma.aPIKey.findFirst({
      where: {
        secretHash: sha256(rawToken),
        revokedAt: null,
      },
    });

    if (apiKey) {
      const membership = await prisma.membership.findFirst({
        where: {
          userId: apiKey.userId,
          organizationId: apiKey.organizationId,
        },
      });

      if (!membership) {
        request.auth = null;
        return;
      }

      request.auth = {
        userId: apiKey.userId,
        organizationId: apiKey.organizationId,
        role: membershipRoleToKey(membership.role),
        authMethod: 'apiKey',
        apiKeyId: apiKey.id,
      };
      return;
    }

    try {
      const authUser = await getUserFromAccessToken(rawToken);
      const identity = await ensureControlPlaneIdentity(authUser);

      request.auth = {
        userId: identity.user.id,
        organizationId: identity.membership.organizationId,
        role: membershipRoleToKey(identity.membership.role),
        authMethod: 'accessToken',
      };
      return;
    } catch (error) {
      request.log.warn(error);
      request.auth = null;
    }
  });
});
