import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma, type Prisma } from '@jostrix/db';

const querySchema = z.object({
  targetType: z.enum(['database', 'project', 'apikey', 'organization', 'user']).optional(),
  databaseId: z.string().min(1).optional(),
  /** Id of the last entry already received. */
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

type AuditLogEntry = Prisma.AuditLogGetPayload<{
  include: {
    actorUser: { select: { name: true } };
    database: { select: { name: true } };
  };
}>;

function serializeAuditLog(log: AuditLogEntry) {
  const actorType = log.action.startsWith('admin.')
    ? 'support'
    : log.action.startsWith('system.')
      ? 'system'
      : 'user';

  return {
    id: log.id,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    database: log.databaseId ? { id: log.databaseId, name: log.database?.name ?? null } : null,
    // Customers see that support acted, but not which administrator or from where.
    actor: { type: actorType, name: actorType === 'user' ? (log.actorUser?.name ?? null) : null },
    ipAddress: actorType === 'user' ? log.ipAddress : null,
    createdAt: log.createdAt.toISOString(),
    metadata: log.metadata,
  };
}

export const auditRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/audit-logs',
    { schema: { tags: ['audit'], summary: 'List audit events, newest first' } },
    async (request) => {
      const auth = request.authorize('audit:read');
      const { targetType, databaseId, cursor, limit } = querySchema.parse(request.query);

      const logs = await prisma.auditLog.findMany({
        where: {
          organizationId: auth.organizationId,
          ...(targetType ? { targetType } : {}),
          ...(databaseId ? { databaseId } : {}),
        },
        include: {
          actorUser: { select: { name: true } },
          database: { select: { name: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        // One extra row tells whether there is another page.
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });

      const page = logs.slice(0, limit);
      return {
        items: page.map(serializeAuditLog),
        nextCursor: logs.length > limit ? (page.at(-1)?.id ?? null) : null,
      };
    },
  );
};
