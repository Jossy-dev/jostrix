import { Redis } from 'ioredis';
import pino from 'pino';
import { Worker } from 'bullmq';
import { parseControlPlaneEnv } from '@jostrix/config';
import { decryptSecret, prisma } from '@jostrix/db';
import {
  AgentProvisioningProvider,
  DockerProvisioningProvider,
  MockProvisioningProvider,
  queueNames,
  type MeteringJobPayload,
  type ProvisioningJobPayload,
} from '@jostrix/runtime';
import { loadLocalEnv } from './load-local-env.js';

loadLocalEnv();
const env = parseControlPlaneEnv(process.env);

const loggerOptions =
  env.NODE_ENV === 'development'
    ? {
        level: 'debug' as const,
        transport: {
          target: 'pino-pretty',
          options: { translateTime: 'SYS:standard', ignore: 'pid,hostname' },
        },
      }
    : {
        level: 'info' as const,
      };

const logger = pino(loggerOptions);

const connection = new Redis(env.QUEUE_REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

const provider =
  env.PROVISIONING_PROVIDER === 'agent'
    ? new AgentProvisioningProvider(env.RUNTIME_AGENT_URL, env.RUNTIME_AGENT_TOKEN)
    : env.PROVISIONING_PROVIDER === 'docker'
      ? new DockerProvisioningProvider(env.DOCKER_BINARY, env.DOCKER_RUNTIME_IMAGE)
      : new MockProvisioningProvider();

async function handleProvisioningJob(payload: ProvisioningJobPayload) {
  const task = await prisma.provisioningTask.findUnique({
    where: { id: payload.taskId },
    include: {
      database: {
        include: {
          credentials: {
            where: { revokedAt: null },
            orderBy: { createdAt: 'desc' },
          },
          region: true,
          host: true,
        },
      },
    },
  });

  if (!task?.database) {
    throw new Error(`Provisioning task ${payload.taskId} could not be loaded.`);
  }

  await prisma.provisioningTask.update({
    where: { id: task.id },
    data: {
      status: 'RUNNING',
      attempts: { increment: 1 },
      startedAt: new Date(),
    },
  });

  try {
    if (payload.type === 'CREATE_DATABASE') {
      const redisCredential = task.database.credentials.find(
        (item) => item.type === 'REDIS_PASSWORD' && item.secretCiphertext,
      );
      if (!redisCredential?.secretCiphertext) {
        throw new Error('Redis credential missing for provisioning.');
      }

      const password = decryptSecret(redisCredential.secretCiphertext, env.ENCRYPTION_KEY);
      const result = await provider.createDatabase({
        databaseId: task.database.id,
        slug: task.database.slug,
        image: env.DOCKER_RUNTIME_IMAGE,
        password,
        network: env.DOCKER_NETWORK,
        publicHost: env.DATABASE_PUBLIC_HOST,
        portRange: {
          start: env.PROVISIONING_PORT_START,
          end: env.PROVISIONING_PORT_END,
        },
      });

      await prisma.$transaction([
        prisma.database.update({
          where: { id: task.database.id },
          data: {
            status: 'READY',
            endpointHost: result.endpointHost,
            endpointPort: result.endpointPort,
            internalHost: result.internalHost,
            internalPort: result.internalPort,
            lastProvisionedAt: new Date(),
          },
        }),
        prisma.provisioningTask.update({
          where: { id: task.id },
          data: {
            status: 'SUCCEEDED',
            output: result,
            finishedAt: new Date(),
          },
        }),
      ]);
      return;
    }

    if (payload.type === 'DELETE_DATABASE') {
      await provider.deleteDatabase(task.database.id);
      await prisma.$transaction([
        prisma.database.update({
          where: { id: task.database.id },
          data: {
            deletedAt: new Date(),
          },
        }),
        prisma.provisioningTask.update({
          where: { id: task.id },
          data: {
            status: 'SUCCEEDED',
            output: { deleted: true },
            finishedAt: new Date(),
          },
        }),
      ]);
      return;
    }

    await prisma.provisioningTask.update({
      where: { id: task.id },
      data: {
        status: 'SUCCEEDED',
        output: { noop: true },
        finishedAt: new Date(),
      },
    });
  } catch (error) {
    logger.error(error);
    await prisma.$transaction([
      prisma.database.update({
        where: { id: task.database.id },
        data: {
          status: payload.type === 'DELETE_DATABASE' ? 'FAILED' : 'FAILED',
        },
      }),
      prisma.provisioningTask.update({
        where: { id: task.id },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown worker error',
          finishedAt: new Date(),
        },
      }),
    ]);
  }
}

async function handleMeteringJob(payload: MeteringJobPayload) {
  const usageEvent = await prisma.usageEvent.findUnique({
    where: { id: payload.usageEventId },
  });
  const database = await prisma.database.findUnique({
    where: { id: payload.databaseId },
  });

  if (!usageEvent || !database) {
    return;
  }

  const bucketStart = new Date(payload.bucketStart);
  const existing = await prisma.usageRollup.findUnique({
    where: {
      databaseId_bucketStart_bucketSize: {
        databaseId: payload.databaseId,
        bucketStart,
        bucketSize: 'hour',
      },
    },
  });

  if (!existing) {
    await prisma.usageRollup.create({
      data: {
        databaseId: payload.databaseId,
        bucketStart,
        bucketSize: 'hour',
        commands: 1,
        bandwidthMb: Number(((usageEvent.bytesIn + usageEvent.bytesOut) / 1024 / 1024).toFixed(6)),
        storageMb: database.storageUsageMb,
        avgLatencyMs: usageEvent.durationMs,
        p95LatencyMs: usageEvent.durationMs,
        p99LatencyMs: usageEvent.durationMs,
      },
    });
    return;
  }

  const nextCommands = existing.commands + 1;
  const nextBandwidth =
    existing.bandwidthMb + Number(((usageEvent.bytesIn + usageEvent.bytesOut) / 1024 / 1024).toFixed(6));
  const nextAvgLatency =
    (existing.avgLatencyMs * existing.commands + usageEvent.durationMs) / nextCommands;

  await prisma.usageRollup.update({
    where: { id: existing.id },
    data: {
      commands: nextCommands,
      bandwidthMb: nextBandwidth,
      storageMb: database.storageUsageMb,
      avgLatencyMs: nextAvgLatency,
      p95LatencyMs:
        usageEvent.durationMs > existing.p95LatencyMs ? usageEvent.durationMs : existing.p95LatencyMs,
      p99LatencyMs:
        usageEvent.durationMs > existing.p99LatencyMs ? usageEvent.durationMs : existing.p99LatencyMs,
    },
  });
}

const provisioningWorker = new Worker<ProvisioningJobPayload>(
  queueNames.provisioning,
  async (job) => handleProvisioningJob(job.data),
  { connection },
);

const meteringWorker = new Worker<MeteringJobPayload>(
  queueNames.metering,
  async (job) => handleMeteringJob(job.data),
  { connection },
);

provisioningWorker.on('completed', (job) => {
  logger.info({ jobId: job?.id }, 'Provisioning job completed');
});

provisioningWorker.on('failed', (job, error) => {
  logger.error({ jobId: job?.id, error }, 'Provisioning job failed');
});

meteringWorker.on('failed', (job, error) => {
  logger.error({ jobId: job?.id, error }, 'Metering job failed');
});

logger.info('JoStrix control worker started');

async function shutdown() {
  await provisioningWorker.close();
  await meteringWorker.close();
  await connection.quit();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
