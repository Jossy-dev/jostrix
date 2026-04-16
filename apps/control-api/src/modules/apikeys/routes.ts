import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jostrix/db';
import { hasPermission } from '@jostrix/config';
import { createSecret, sha256 } from '@jostrix/runtime';
import { writeAuditLog } from '../../lib/audit.js';
import { serializeApiKey } from '../../lib/serializers.js';

const apiKeySchema = z.object({
  name: z.string().min(2).max(64),
  scopes: z.array(z.string()).min(1).max(10),
});

export const apiKeyRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api-keys', { schema: { tags: ['api-keys'], summary: 'List API keys' } }, async (request) => {
    const auth = await request.requireAuth();
    const apiKeys = await prisma.aPIKey.findMany({
      where: {
        organizationId: auth.organizationId,
        revokedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      items: apiKeys.map(serializeApiKey),
    };
  });

  app.post('/api-keys', { schema: { tags: ['api-keys'], summary: 'Create an API key' } }, async (request, reply) => {
    const auth = await request.requireAuth();
    request.assertCsrf();

    if (!hasPermission(auth.role, 'apikey:write')) {
      throw app.httpErrors.forbidden('You do not have permission to create API keys.');
    }

    const input = apiKeySchema.parse(request.body);
    const rawKey = createSecret('jxa', 20);
    const prefix = rawKey.slice(0, 12);
    const apiKey = await prisma.aPIKey.create({
      data: {
        organizationId: auth.organizationId,
        userId: auth.userId,
        name: input.name,
        prefix,
        secretHash: sha256(rawKey),
        scopes: input.scopes,
      },
    });

    await writeAuditLog({
      organizationId: auth.organizationId,
      actorUserId: auth.userId,
      action: 'apikey.created',
      targetType: 'apikey',
      targetId: apiKey.id,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    });

    return reply.code(201).send({
      apiKey: serializeApiKey(apiKey),
      secret: rawKey,
    });
  });

  app.delete('/api-keys/:id', { schema: { tags: ['api-keys'], summary: 'Revoke an API key' } }, async (request, reply) => {
    const auth = await request.requireAuth();
    request.assertCsrf();

    const params = z.object({ id: z.string() }).parse(request.params);
    await prisma.aPIKey.updateMany({
      where: {
        id: params.id,
        organizationId: auth.organizationId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    await writeAuditLog({
      organizationId: auth.organizationId,
      actorUserId: auth.userId,
      action: 'apikey.revoked',
      targetType: 'apikey',
      targetId: params.id,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    });

    return reply.code(204).send();
  });
};
