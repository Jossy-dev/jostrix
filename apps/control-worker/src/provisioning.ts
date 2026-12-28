import type { Job } from 'bullmq';
import { decryptSecret, prisma, type Database, type Prisma } from '@jostrix/db';
import type { ProvisioningJobPayload } from '@jostrix/runtime';
import { env } from './env.js';
import { recordDatabaseEvent, transitionDatabase } from './events.js';
import { logger } from './logger.js';
import { sampleUsage } from './metering.js';
import { provider } from './provider.js';

async function createDatabase(database: Database): Promise<Prisma.InputJsonObject> {
  // The owner may have deleted the database while this task was waiting.
  if (database.status !== 'PROVISIONING') {
    return { skipped: true };
  }

  const credential = await prisma.databaseCredential.findFirstOrThrow({
    where: { databaseId: database.id, type: 'REDIS_PASSWORD', revokedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  if (!credential.secretCiphertext) {
    throw new Error('The database password is missing.');
  }

  const result = await provider.createDatabase({
    databaseId: database.id,
    password: decryptSecret(credential.secretCiphertext, env.ENCRYPTION_KEY),
    memoryMb: database.memoryMb,
  });

  // Matching on the status keeps a deletion that started meanwhile from being overwritten.
  await prisma.$transaction((tx) =>
    transitionDatabase(
      tx,
      database,
      {
        from: { status: 'PROVISIONING' },
        data: {
          status: 'READY',
          endpointHost: result.endpointHost,
          endpointPort: result.endpointPort,
          tlsEndpointHost: result.tlsEndpointHost,
          tlsEndpointPort: result.tlsEndpointPort,
          internalHost: result.internalHost,
          internalPort: result.internalPort,
          lastProvisionedAt: new Date(),
        },
      },
      'system.database_ready',
    ),
  );
  return { ...result };
}

async function deleteDatabase(database: Database): Promise<Prisma.InputJsonObject> {
  // Count the last minutes of usage. A database that never started has none to count.
  await sampleUsage(database.id).catch((error: unknown) =>
    logger.debug({ err: error, databaseId: database.id }, 'No final usage sample'),
  );
  await provider.deleteDatabase(database.id);
  await prisma.$transaction(async (tx) => {
    await tx.database.update({ where: { id: database.id }, data: { deletedAt: new Date() } });
    await recordDatabaseEvent(tx, database, 'system.database_deleted');
  });
  return { deleted: true };
}

export async function handleProvisioningJob(job: Job<ProvisioningJobPayload>) {
  const { taskId } = job.data;
  const task = await prisma.provisioningTask.findUnique({
    where: { id: taskId },
    include: { database: true },
  });

  if (!task || task.status === 'SUCCEEDED' || task.status === 'FAILED') {
    return;
  }

  await prisma.provisioningTask.update({
    where: { id: taskId },
    data: { status: 'RUNNING', attempts: { increment: 1 }, startedAt: new Date() },
  });

  try {
    const output =
      task.type === 'CREATE_DATABASE'
        ? await createDatabase(task.database)
        : task.type === 'DELETE_DATABASE'
          ? await deleteDatabase(task.database)
          : { skipped: true };

    await prisma.provisioningTask.update({
      where: { id: taskId },
      data: { status: 'SUCCEEDED', output, errorMessage: null, finishedAt: new Date() },
    });
  } catch (error) {
    const isLastAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
    await prisma.provisioningTask.update({
      where: { id: taskId },
      data: {
        status: isLastAttempt ? 'FAILED' : 'QUEUED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        ...(isLastAttempt ? { finishedAt: new Date() } : {}),
      },
    });
    if (isLastAttempt) {
      await prisma.$transaction((tx) =>
        transitionDatabase(
          tx,
          task.database,
          { from: { status: { in: ['PROVISIONING', 'DELETING'] } }, data: { status: 'FAILED' } },
          'system.database_failed',
          { operation: task.type },
        ),
      );
    }
    throw error;
  }
}
