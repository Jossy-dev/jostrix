import { prisma } from '@jostrix/db';
import { provider } from './provider.js';
import { computeUsageDelta, hourBucket, mergeAverageLatency, toStorageMb } from './usage.js';
/**
 * Reads the engine's own counters and records what was used since the last sample. This is
 * the only place usage is counted, so REST and native Redis clients are treated the same.
 */
export async function sampleUsage(databaseId, now = new Date()) {
    const stats = await provider.getStats(databaseId);
    const cursor = await prisma.usageCursor.findUnique({ where: { databaseId } });
    const delta = computeUsageDelta(cursor && {
        runId: cursor.runId,
        commands: Number(cursor.commands),
        busyMicros: Number(cursor.busyMicros),
        networkBytes: Number(cursor.networkBytes),
    }, stats);
    const storageMb = toStorageMb(stats.usedMemoryBytes);
    const bucket = { databaseId, bucketStart: hourBucket(now), bucketSize: 'hour' };
    const nextCursor = {
        runId: stats.runId,
        commands: BigInt(stats.commands),
        busyMicros: BigInt(stats.busyMicros),
        networkBytes: BigInt(stats.networkBytes),
        sampledAt: now,
    };
    // One transaction, so a crash can neither lose usage nor count it twice.
    await prisma.$transaction(async (tx) => {
        const rollup = await tx.usageRollup.findUnique({ where: { databaseId_bucketStart_bucketSize: bucket } });
        const latency = {
            avgLatencyMs: mergeAverageLatency(rollup, delta),
            p95LatencyMs: stats.p95LatencyMs,
            p99LatencyMs: stats.p99LatencyMs,
        };
        await tx.usageRollup.upsert({
            where: { databaseId_bucketStart_bucketSize: bucket },
            create: { ...bucket, ...latency, storageMb, commands: delta.commands, bandwidthMb: delta.bandwidthMb },
            update: {
                ...latency,
                storageMb,
                commands: { increment: delta.commands },
                bandwidthMb: { increment: delta.bandwidthMb },
            },
        });
        await tx.database.update({
            where: { id: databaseId },
            data: {
                commandCountMonth: { increment: delta.commands },
                bandwidthUsageMb: { increment: delta.bandwidthMb },
                storageUsageMb: storageMb,
                p95LatencyMs: stats.p95LatencyMs,
                p99LatencyMs: stats.p99LatencyMs,
                lastMeteredAt: now,
            },
        });
        await tx.usageCursor.upsert({
            where: { databaseId },
            create: { databaseId, ...nextCursor },
            update: nextCursor,
        });
    });
}
//# sourceMappingURL=metering.js.map