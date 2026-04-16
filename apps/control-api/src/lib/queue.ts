import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { queueNames } from '@jostrix/runtime';
import { env } from '../env.js';

const connection = new Redis(env.QUEUE_REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

export const provisioningQueue = new Queue(queueNames.provisioning, { connection });
export const meteringQueue = new Queue(queueNames.metering, { connection });
