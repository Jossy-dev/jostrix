import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jostrix/db';
import { queueNames } from '@jostrix/runtime';
import { env } from '../../env.js';
import { meteringQueue, provisioningQueue } from '../../lib/queue.js';

function assertInternal(request: { headers: Record<string, unknown> }) {
  const token = request.headers['x-internal-token'];
  if (token !== env.INTERNAL_API_TOKEN) {
    throw new Error('Invalid internal token.');
  }
}

export const internalRoutes: FastifyPluginAsync = async (app) => {
  app.post('/internal/provisioning/create', { schema: { tags: ['internal'], summary: 'Queue a provisioning create task' } }, async (request) => {
    assertInternal(request as never);
    const input = z.object({ taskId: z.string(), databaseId: z.string() }).parse(request.body);
    await provisioningQueue.add(queueNames.provisioning, {
      taskId: input.taskId,
      databaseId: input.databaseId,
      type: 'CREATE_DATABASE',
    });

    return { queued: true };
  });

  app.post('/internal/provisioning/delete', { schema: { tags: ['internal'], summary: 'Queue a provisioning delete task' } }, async (request) => {
    assertInternal(request as never);
    const input = z.object({ taskId: z.string(), databaseId: z.string() }).parse(request.body);
    await provisioningQueue.add(queueNames.provisioning, {
      taskId: input.taskId,
      databaseId: input.databaseId,
      type: 'DELETE_DATABASE',
    });

    return { queued: true };
  });

  app.post('/internal/metering/ingest', { schema: { tags: ['internal'], summary: 'Queue metering aggregation jobs' } }, async (request) => {
    assertInternal(request as never);
    const input = z.object({ usageEventId: z.string(), databaseId: z.string(), bucketStart: z.string() }).parse(request.body);
    const usageEvent = await prisma.usageEvent.findUnique({
      where: { id: input.usageEventId },
    });
    if (!usageEvent) {
      throw app.httpErrors.notFound('Usage event not found.');
    }

    await meteringQueue.add(queueNames.metering, input);
    return { queued: true };
  });
};
