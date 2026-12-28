import { Queue, Worker } from 'bullmq';
import { ensureControlPlaneBootstrap, prisma } from '@jostrix/db';
import { queueNames } from '@jostrix/runtime';
import { Redis } from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';
import { runMaintenance } from './maintenance.js';
import { handleProvisioningJob } from './provisioning.js';
await ensureControlPlaneBootstrap();
const connection = new Redis(env.QUEUE_REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
});
connection.on('error', (error) => logger.error({ err: error }, 'Queue connection error'));
const provisioningQueue = new Queue(queueNames.provisioning, { connection });
const maintenanceQueue = new Queue(queueNames.maintenance, { connection });
// The scheduler lives in Redis, so adding worker instances does not add samples.
await maintenanceQueue.upsertJobScheduler('maintenance', { every: env.USAGE_SAMPLE_INTERVAL_SECONDS * 1000 }, { name: 'maintenance', opts: { removeOnComplete: true, removeOnFail: 20 } });
const workers = [
    new Worker(queueNames.provisioning, handleProvisioningJob, {
        connection,
        concurrency: 2,
        lockDuration: 180_000,
    }),
    new Worker(queueNames.maintenance, () => runMaintenance(provisioningQueue), {
        connection,
        lockDuration: 180_000,
    }),
];
for (const worker of workers) {
    worker.on('completed', (job) => logger.debug({ queue: worker.name, jobId: job.id }, 'Job completed'));
    worker.on('failed', (job, error) => logger.error({ queue: worker.name, jobId: job?.id, err: error }, 'Job failed'));
    worker.on('error', (error) => logger.error({ queue: worker.name, err: error }, 'Worker error'));
}
logger.info('JoStrix control worker started');
let isShuttingDown = false;
async function shutdown(exitCode) {
    if (isShuttingDown) {
        return;
    }
    isShuttingDown = true;
    try {
        await Promise.all(workers.map((worker) => worker.close()));
        await Promise.all([provisioningQueue.close(), maintenanceQueue.close()]);
        await connection.quit();
        await prisma.$disconnect();
    }
    finally {
        process.exit(exitCode);
    }
}
process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));
process.on('unhandledRejection', (error) => {
    logger.fatal({ err: error }, 'Unhandled rejection');
    void shutdown(1);
});
process.on('uncaughtException', (error) => {
    logger.fatal({ err: error }, 'Uncaught exception');
    void shutdown(1);
});
//# sourceMappingURL=index.js.map