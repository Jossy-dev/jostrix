import { databaseMemoryFor, isOverQuota, resolvePlan, usagePeriodStart } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { provisioningJobOptions } from '@jostrix/runtime';
import { transitionDatabase } from './events.js';
import { logger } from './logger.js';
import { sampleUsage } from './metering.js';
import { provider } from './provider.js';
const sampleConcurrency = 5;
const stuckTaskAgeMs = 60_000;
const rollupRetentionDays = 90;
async function forEachLimited(items, limit, handle) {
    const queue = [...items];
    const run = async () => {
        for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
            await handle(item);
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
}
/** Runs an operation on one database without letting its failure affect the others. */
async function attempt(databaseId, action, operation) {
    try {
        await operation();
    }
    catch (error) {
        logger.warn({ err: error, databaseId, action }, 'Database maintenance step failed');
    }
}
/** Queues saved tasks that never reached the queue, for example during a Redis outage. */
export async function recoverTasks(queue) {
    const tasks = await prisma.provisioningTask.findMany({
        where: {
            status: { in: ['QUEUED', 'RUNNING'] },
            updatedAt: { lt: new Date(Date.now() - stuckTaskAgeMs) },
        },
        select: { id: true },
        take: 50,
    });
    for (const { id } of tasks) {
        // Adding a job whose id is still queued or running does nothing.
        await queue.add('provision', { taskId: id }, provisioningJobOptions(id));
    }
}
async function sampleAllDatabases() {
    const databases = await prisma.database.findMany({
        where: { status: 'READY', deletedAt: null },
        select: { id: true },
    });
    await forEachLimited(databases, sampleConcurrency, ({ id }) => attempt(id, 'sample-usage', () => sampleUsage(id)));
}
/** Starts a fresh allowance at the beginning of each month. */
export async function resetExpiredPeriods(now = new Date()) {
    const periodStart = usagePeriodStart(now);
    await prisma.database.updateMany({
        where: { usagePeriodStart: { lt: periodStart }, deletedAt: null },
        data: { usagePeriodStart: periodStart, commandCountMonth: 0, bandwidthUsageMb: 0 },
    });
}
/** Applies each workspace's plan: suspends or resumes on quota, and resizes after a plan change. */
export async function enforcePlans(now = new Date()) {
    const organizations = await prisma.organization.findMany({
        where: { databases: { some: { deletedAt: null } } },
        select: {
            billingAccount: { select: { planKey: true } },
            databases: {
                // Deleted databases still count, otherwise deleting one would restore the allowance.
                where: { OR: [{ deletedAt: null }, { usagePeriodStart: { gte: usagePeriodStart(now) } }] },
                include: { host: { select: { capacityMb: true } } },
            },
        },
    });
    for (const { billingAccount, databases } of organizations) {
        const plan = resolvePlan(billingAccount?.planKey);
        const overQuota = isOverQuota(plan, {
            commands: databases.reduce((sum, database) => sum + database.commandCountMonth, 0),
            bandwidthMb: databases.reduce((sum, database) => sum + database.bandwidthUsageMb, 0),
        });
        for (const database of databases.filter((item) => !item.deletedAt)) {
            if (overQuota && database.status === 'READY') {
                await attempt(database.id, 'suspend', async () => {
                    await provider.setAccess(database.id, false);
                    await prisma.$transaction((tx) => transitionDatabase(tx, database, { from: { status: 'READY' }, data: { status: 'PAUSED', suspensionReason: 'QUOTA' } }, 'system.database_suspended', { reason: 'QUOTA', plan: plan.name }));
                    logger.info({ databaseId: database.id }, 'Database suspended: monthly quota used');
                });
            }
            else if (!overQuota && database.status === 'PAUSED' && database.suspensionReason === 'QUOTA') {
                await attempt(database.id, 'resume', async () => {
                    await provider.setAccess(database.id, true);
                    await prisma.$transaction((tx) => transitionDatabase(tx, database, {
                        from: { status: 'PAUSED', suspensionReason: 'QUOTA' },
                        data: { status: 'READY', suspensionReason: null },
                    }, 'system.database_resumed'));
                    logger.info({ databaseId: database.id }, 'Database resumed');
                });
            }
            const isRunning = database.status === 'READY' || database.status === 'PAUSED';
            const memoryMb = database.host ? databaseMemoryFor(plan, database.host.capacityMb) : database.memoryMb;
            const needsResize = database.memoryMb !== memoryMb;
            if (isRunning && (needsResize || database.planKey !== plan.key)) {
                await attempt(database.id, 'apply-plan', async () => {
                    if (needsResize) {
                        await provider.resizeDatabase(database.id, memoryMb);
                    }
                    await prisma.database.update({
                        where: { id: database.id },
                        data: { planKey: plan.key, memoryMb },
                    });
                });
            }
        }
    }
}
async function pruneOldRollups(now = new Date()) {
    const cutoff = new Date(now.getTime() - rollupRetentionDays * 24 * 60 * 60 * 1000);
    await prisma.usageRollup.deleteMany({ where: { bucketStart: { lt: cutoff } } });
}
export async function runMaintenance(queue) {
    await recoverTasks(queue);
    // Reset before sampling, so usage is always added to the period it was measured in.
    await resetExpiredPeriods();
    await sampleAllDatabases();
    await enforcePlans();
    await pruneOldRollups();
}
//# sourceMappingURL=maintenance.js.map