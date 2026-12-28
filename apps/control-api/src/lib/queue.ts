import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { provisioningJobOptions, queueNames, type ProvisioningJobPayload } from '@jostrix/runtime';
import { env } from '../env.js';
import { logger } from './logger.js';

const connection = new Redis(env.QUEUE_REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

connection.on('error', (error) => logger.error({ err: error }, 'Queue connection error'));

const provisioningQueue = new Queue<ProvisioningJobPayload>(queueNames.provisioning, { connection });

/**
 * Hands a saved task to the worker. The task row is the source of truth: if the queue is
 * briefly unavailable the worker picks the task up later, so the request still succeeds.
 */
export async function enqueueProvisioningTask(taskId: string) {
  try {
    await provisioningQueue.add('provision', { taskId }, provisioningJobOptions(taskId));
  } catch (error) {
    logger.error({ err: error, taskId }, 'Task saved but not queued; the worker will recover it');
  }
}

export async function closeQueue() {
  await provisioningQueue.close();
  await connection.quit();
}
