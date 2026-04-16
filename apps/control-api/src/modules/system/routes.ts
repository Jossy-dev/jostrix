import type { FastifyPluginAsync } from 'fastify';
import { prisma } from '@jostrix/db';

export const systemRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', { schema: { tags: ['system'], summary: 'Liveness and readiness check' } }, async () => {
    return {
      ok: true,
      service: 'jostrix-control-api',
      timestamp: new Date().toISOString(),
    };
  });

  app.get('/metrics', { schema: { tags: ['system'], summary: 'Metrics scaffold endpoint' } }, async (_request, reply) => {
    reply.type('text/plain; version=0.0.4');
    return [
      '# HELP jostrix_control_plane_up Control plane readiness',
      '# TYPE jostrix_control_plane_up gauge',
      'jostrix_control_plane_up 1',
    ].join('\n');
  });

  app.get('/audit-logs', { schema: { tags: ['system'], summary: 'List recent audit events' } }, async (request) => {
    const auth = await request.requireAuth();
    const logs = await prisma.auditLog.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return {
      items: logs.map((log) => ({
        id: log.id,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        createdAt: log.createdAt.toISOString(),
        metadata: log.metadata,
      })),
    };
  });
};
