import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { planCatalog, validateRedisCommand } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { queueNames, sha256 } from '@jostrix/runtime';
import { env } from '../../env.js';
import { meteringQueue } from '../../lib/queue.js';
import { getDatabaseRedisClient } from '../../lib/redis-client.js';

const argsSchema = z.object({
  args: z.array(z.string()).max(99).default([]),
});

export const restRoutes: FastifyPluginAsync = async (app) => {
  app.post('/rest/:databaseId/:command', { schema: { tags: ['rest'], summary: 'Execute a safe Redis command through the REST proxy' } }, async (request, reply) => {
    const params = z
      .object({
        databaseId: z.string(),
        command: z.string().min(1),
      })
      .parse(request.params);
    const body = argsSchema.parse(request.body ?? {});
    const validation = validateRedisCommand(params.command, body.args);

    if (!validation.ok) {
      throw app.httpErrors.badRequest(validation.reason);
    }

    const database = await prisma.database.findUnique({
      where: { id: params.databaseId },
      include: {
        credentials: {
          where: {
            type: 'REST_TOKEN',
            revokedAt: null,
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!database || database.status !== 'READY') {
      throw app.httpErrors.notFound('Database not found or not ready.');
    }

    const bearerToken = request.headers.authorization?.startsWith('Bearer ')
      ? request.headers.authorization.slice('Bearer '.length)
      : null;
    const restCredential = database.credentials[0];

    const actor = request.auth;
    const restTokenMatches =
      bearerToken && restCredential?.tokenHash === sha256(bearerToken) && database.organizationId;

    if (!restTokenMatches) {
      if (!actor || actor.organizationId !== database.organizationId) {
        throw app.httpErrors.unauthorized('Valid database REST token or API credentials required.');
      }
    }

    const plan = planCatalog[(database.planKey as keyof typeof planCatalog) ?? 'free'];
    if (database.commandCountMonth >= plan.monthlyCommands) {
      throw app.httpErrors.paymentRequired('This database has exhausted its monthly command quota.');
    }

    const client = await getDatabaseRedisClient(database.id);
    const startedAt = performance.now();
    const result = await client.call(validation.command.toUpperCase(), ...body.args);
    const durationMs = performance.now() - startedAt;
    const bytesIn = Buffer.byteLength(JSON.stringify(body.args));
    const bytesOut = Buffer.byteLength(JSON.stringify(result));
    const occurredAt = new Date();

    const usageEvent = await prisma.$transaction(async (tx) => {
      await tx.database.update({
        where: { id: database.id },
        data: {
          commandCountMonth: { increment: 1 },
          bandwidthUsageMb: { increment: Number(((bytesIn + bytesOut) / 1024 / 1024).toFixed(6)) },
          lastMeteredAt: occurredAt,
          p95LatencyMs: durationMs > database.p95LatencyMs ? durationMs : database.p95LatencyMs,
          p99LatencyMs: durationMs > database.p99LatencyMs ? durationMs : database.p99LatencyMs,
        },
      });

      return tx.usageEvent.create({
        data: {
          databaseId: database.id,
          command: validation.command,
          statusCode: 200,
          bytesIn,
          bytesOut,
          durationMs,
          occurredAt,
        },
      });
    });

    await meteringQueue.add(queueNames.metering, {
      databaseId: database.id,
      usageEventId: usageEvent.id,
      bucketStart: new Date(
        Date.UTC(
          occurredAt.getUTCFullYear(),
          occurredAt.getUTCMonth(),
          occurredAt.getUTCDate(),
          occurredAt.getUTCHours(),
          0,
          0,
          0,
        ),
      ).toISOString(),
    });

    reply.header('x-jostrix-latency-ms', durationMs.toFixed(2));
    reply.header('x-jostrix-quota-plan', plan.key);
    reply.header('x-jostrix-proxy', env.CONTROL_API_URL);

    return {
      result,
      command: validation.command,
      durationMs: Number(durationMs.toFixed(2)),
    };
  });
};
