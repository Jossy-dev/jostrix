import { Redis } from 'ioredis';
import pino from 'pino';
import { Worker } from 'bullmq';
import { parseControlWorkerEnv } from '@jostrix/config';
import { decryptSecret, ensureControlPlaneBootstrap, prisma } from '@jostrix/db';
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
const env = parseControlWorkerEnv(process.env);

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

connection.on('error', (error) => {
  logger.error({ error }, 'Queue Redis connection emitted an error');
});

function createProvisioningProvider() {
  if (env.PROVISIONING_PROVIDER === 'agent') {
    if (!env.RUNTIME_AGENT_TOKEN) {
      throw new Error('RUNTIME_AGENT_TOKEN or INTERNAL_API_TOKEN must be set when PROVISIONING_PROVIDER=agent.');
    }

    return new AgentProvisioningProvider(env.RUNTIME_AGENT_URL, env.RUNTIME_AGENT_TOKEN);
  }

  if (env.PROVISIONING_PROVIDER === 'docker') {
    return new DockerProvisioningProvider({
      dockerBinary: env.DOCKER_BINARY,
      runtimeImage: env.DOCKER_RUNTIME_IMAGE,
      tlsGatewayImage: env.DOCKER_TLS_PROXY_IMAGE,
      runtimeStateDir: env.RUNTIME_STATE_DIR,
      defaultTcpBindHost: env.REDIS_TCP_BIND_HOST,
      defaultTlsBindHost: env.REDIS_TLS_BIND_HOST,
    });
  }

  return new MockProvisioningProvider();
}

const provider = createProvisioningProvider();
await ensureControlPlaneBootstrap();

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
        tcpEnabled: env.REDIS_TCP_ENABLED,
        tcpBindHost: env.REDIS_TCP_BIND_HOST,
        tlsEnabled: env.REDIS_TLS_ENABLED,
        tlsBindHost: env.REDIS_TLS_BIND_HOST,
        tlsPortRange: {
          start: env.REDIS_TLS_PORT_START,
          end: env.REDIS_TLS_PORT_END,
        },
        tlsGatewayImage: env.DOCKER_TLS_PROXY_IMAGE,
        gatewayStateDir: env.RUNTIME_STATE_DIR,
        ...(env.REDIS_TLS_PEM_PATH ? { tlsPemPath: env.REDIS_TLS_PEM_PATH } : {}),
      });

      await prisma.$transaction([
        prisma.database.update({
          where: { id: task.database.id },
          data: {
            status: 'READY',
            endpointHost: result.endpointHost ?? null,
            endpointPort: result.endpointPort ?? null,
            tlsEndpointHost: result.tlsEndpointHost ?? null,
            tlsEndpointPort: result.tlsEndpointPort ?? null,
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

provisioningWorker.on('error', (error) => {
  logger.fatal({ error }, 'Provisioning worker crashed');
});

meteringWorker.on('error', (error) => {
  logger.fatal({ error }, 'Metering worker crashed');
});

logger.info('JoStrix control worker started');

let shuttingDown = false;

async function shutdown(exitCode = 0) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  try {
    await provisioningWorker.close();
    await meteringWorker.close();
    await connection.quit();
    await prisma.$disconnect();
  } finally {
    process.exit(exitCode);
  }
}

process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));
process.on('unhandledRejection', (error) => {
  logger.fatal({ error }, 'Unhandled rejection in control worker');
  void shutdown(1);
});
process.on('uncaughtException', (error) => {
  logger.fatal({ error }, 'Uncaught exception in control worker');
  void shutdown(1);
});
