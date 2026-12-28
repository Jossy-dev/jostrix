import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jostrix/db';
import { auditRequest } from '../../lib/audit.js';
import { authCookieNames } from '../../lib/auth.js';
import { forgetAccessToken, refreshSession } from '../../lib/session.js';
import { updateUserName } from '../../lib/supabase.js';

const workspaceSchema = z.object({
  name: z.string().trim().min(2, 'Use at least 2 characters.').max(72, 'Use 72 characters or fewer.'),
});
const profileSchema = z.object({
  name: z.string().trim().min(2, 'Use at least 2 characters.').max(64, 'Use 64 characters or fewer.'),
});

/** The session tokens behind this request, or null when it was not made from a signed-in browser. */
async function browserSession(request: FastifyRequest) {
  const cookies = authCookieNames();
  const accessToken = request.cookies[cookies.accessToken];
  const refreshToken = request.cookies[cookies.refreshToken];
  if (!refreshToken) {
    return null;
  }
  // An expired session was renewed while authenticating, and that renewal is still remembered.
  return accessToken ? { accessToken, refreshToken } : (await refreshSession(refreshToken)).session;
}

export const accountRoutes: FastifyPluginAsync = async (app) => {
  app.patch(
    '/me',
    { schema: { tags: ['account'], summary: 'Change your display name' } },
    async (request) => {
      const auth = request.requireAuth();
      request.assertCsrf();
      const { name } = profileSchema.parse(request.body);
      const session = auth.authMethod === 'cookie' ? await browserSession(request) : null;
      if (!session) {
        throw app.httpErrors.forbidden('Sign in to change your name.');
      }

      // The sign-in service owns the name and would restore the old one, so it has to change there first.
      await updateUserName({ ...session, name });
      forgetAccessToken(session.accessToken);
      await prisma.user.update({ where: { id: auth.userId }, data: { name } });
      return { name };
    },
  );

  app.patch(
    '/workspace',
    { schema: { tags: ['account'], summary: 'Rename the workspace' } },
    async (request) => {
      const auth = request.authorize('team:write');
      const { name } = workspaceSchema.parse(request.body);
      await prisma.organization.update({ where: { id: auth.organizationId }, data: { name } });
      await auditRequest(request, {
        action: 'organization.renamed',
        targetType: 'organization',
        targetId: auth.organizationId,
        metadata: { name },
      });
      return { name };
    },
  );
};
