import { z } from 'zod';
import { resolvePlan, usagePeriodStart } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { toIsoString } from '../../lib/utils.js';
import { buildAllowance, buildUsagePoints, groupRowsByDatabase, resolveUsageWindow, sumUsageRows, } from './report.js';
const querySchema = z.object({
    range: z.enum(['24h', '7d', '30d', '90d']).default('7d'),
    projectId: z.string().min(1).optional(),
    databaseId: z.string().min(1).optional(),
});
function findUsageRows(databaseIds, window) {
    // The column holds UTC without a time zone, so the bound is passed as plain UTC text.
    return prisma.$queryRaw `
    SELECT
      "databaseId",
      date_trunc(${window.unit}::text, "bucketStart") AS "bucket",
      SUM("commands")::float8 AS "commands",
      SUM("bandwidthMb")::float8 AS "bandwidthMb",
      MAX("storageMb")::float8 AS "storageMb",
      SUM("avgLatencyMs" * "commands")::float8 AS "busyMs"
    FROM "UsageRollup"
    WHERE "databaseId" = ANY(${databaseIds}::text[])
      AND "bucketSize" = 'hour'
      AND "bucketStart" >= CAST(${window.from.toISOString()}::text AS timestamp)
    GROUP BY 1, 2`;
}
async function findPreviousTotals(databaseIds, previous) {
    if (!previous) {
        return null;
    }
    const { _sum: sum, _count: count } = await prisma.usageRollup.aggregate({
        where: {
            databaseId: { in: databaseIds },
            bucketSize: 'hour',
            bucketStart: { gte: previous.from, lt: previous.to },
        },
        _sum: { commands: true, bandwidthMb: true },
        _count: true,
    });
    return count > 0 ? { commands: sum.commands ?? 0, bandwidthMb: sum.bandwidthMb ?? 0 } : null;
}
export const usageRoutes = async (app) => {
    app.get('/usage', { schema: { tags: ['usage'], summary: 'Get workspace usage, plan limits, and trends' } }, async (request) => {
        const auth = request.authorize('database:read');
        const { range, projectId, databaseId } = querySchema.parse(request.query);
        const now = new Date();
        const window = resolveUsageWindow(range, now);
        const [billingAccount, databases] = await Promise.all([
            prisma.billingAccount.findUnique({
                where: { organizationId: auth.organizationId },
                select: { planKey: true },
            }),
            prisma.database.findMany({
                where: {
                    organizationId: auth.organizationId,
                    // Deleted databases count towards this month and stay visible in past usage.
                    OR: [
                        { deletedAt: null },
                        { usagePeriodStart: { gte: usagePeriodStart(now) } },
                        { deletedAt: { gte: window.previous?.from ?? window.from } },
                    ],
                },
                include: { project: { select: { id: true, name: true } } },
                orderBy: { createdAt: 'desc' },
            }),
        ]);
        // Filters only ever narrow the caller's own databases, so foreign ids match nothing.
        const selected = databases.filter((database) => (!projectId || database.projectId === projectId) &&
            (!databaseId || database.id === databaseId));
        const selectedIds = selected.map((database) => database.id);
        const [rows, previous] = await Promise.all([
            findUsageRows(selectedIds, window),
            findPreviousTotals(selectedIds, window.previous),
        ]);
        const rowsByDatabase = groupRowsByDatabase(rows);
        const meteredAt = selected.flatMap((database) => database.lastMeteredAt?.getTime() ?? []);
        return {
            ...buildAllowance(resolvePlan(billingAccount?.planKey), databases, now),
            range,
            bucketSize: window.unit,
            lastMeteredAt: meteredAt.length > 0 ? new Date(Math.max(...meteredAt)).toISOString() : null,
            totals: {
                ...sumUsageRows(rows),
                storageMb: selected.reduce((sum, database) => sum + (database.deletedAt ? 0 : database.storageUsageMb), 0),
            },
            previousTotals: previous,
            points: buildUsagePoints(window, selected, rowsByDatabase),
            databases: selected
                .map((database) => ({
                id: database.id,
                name: database.name,
                project: database.project,
                status: database.status,
                suspensionReason: database.suspensionReason,
                deletedAt: toIsoString(database.deletedAt),
                ...sumUsageRows(rowsByDatabase.get(database.id) ?? []),
                storageMb: database.deletedAt ? 0 : database.storageUsageMb,
                memoryMb: database.memoryMb,
                p95LatencyMs: database.p95LatencyMs || null,
            }))
                .filter((database) => !database.deletedAt || database.commands > 0)
                .sort((left, right) => right.commands - left.commands),
        };
    });
};
//# sourceMappingURL=routes.js.map