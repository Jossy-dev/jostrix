import { isOverQuota, usagePeriodStart, type PlanPolicy } from '@jostrix/config';

const hourMs = 60 * 60 * 1000;
const dayMs = 24 * hourMs;

export const usageRanges = {
  '24h': { unit: 'hour', buckets: 24 },
  '7d': { unit: 'hour', buckets: 7 * 24 },
  '30d': { unit: 'day', buckets: 30 },
  '90d': { unit: 'day', buckets: 90 },
} as const;

export type UsageRange = keyof typeof usageRanges;

export interface UsageWindow {
  unit: 'hour' | 'day';
  from: Date;
  buckets: Date[];
  /** The same stretch of time directly before this window. Null when it is no longer stored. */
  previous: { from: Date; to: Date } | null;
}

/** Buckets are aligned to UTC, and the last one is still filling up. */
export function resolveUsageWindow(range: UsageRange, now: Date): UsageWindow {
  const { unit, buckets: count } = usageRanges[range];
  const stepMs = unit === 'hour' ? hourMs : dayMs;
  const from = new Date(Math.floor(now.getTime() / stepMs) * stepMs - (count - 1) * stepMs);
  const lengthMs = count * stepMs;

  return {
    unit,
    from,
    buckets: Array.from({ length: count }, (_, index) => new Date(from.getTime() + index * stepMs)),
    // Rollups are kept for 90 days, so nothing is left to compare the longest range with.
    previous:
      range === '90d'
        ? null
        : { from: new Date(from.getTime() - lengthMs), to: new Date(now.getTime() - lengthMs) },
  };
}

export interface UsageRow {
  databaseId: string;
  bucket: Date;
  commands: number;
  bandwidthMb: number;
  storageMb: number;
  /** Time the engine spent running commands. */
  busyMs: number;
}

export interface UsageDatabase {
  id: string;
  createdAt: Date;
  deletedAt: Date | null;
  storageUsageMb: number;
}

function averageLatency(busyMs: number, commands: number) {
  return commands > 0 ? busyMs / commands : null;
}

export function groupRowsByDatabase(rows: UsageRow[]) {
  const grouped = new Map<string, UsageRow[]>();
  for (const row of rows) {
    const databaseRows = grouped.get(row.databaseId);
    if (databaseRows) {
      databaseRows.push(row);
    } else {
      grouped.set(row.databaseId, [row]);
    }
  }
  return grouped;
}

/** Adds up the rows of all databases per bucket, including buckets in which nothing happened. */
export function buildUsagePoints(
  window: UsageWindow,
  databases: UsageDatabase[],
  rowsByDatabase: Map<string, UsageRow[]>,
) {
  const stepMs = window.unit === 'hour' ? hourMs : dayMs;

  const totals = window.buckets.map((bucket) => ({
    bucketStart: bucket,
    commands: 0,
    bandwidthMb: 0,
    storageMb: 0,
    busyMs: 0,
  }));

  for (const database of databases) {
    const databaseRows = [...(rowsByDatabase.get(database.id) ?? [])].sort(
      (left, right) => left.bucket.getTime() - right.bucket.getTime(),
    );
    const rowsByBucket = new Map(databaseRows.map((row) => [row.bucket.getTime(), row]));
    // Suspended databases are not sampled, but they still hold their data.
    let storageMb = databaseRows[0]?.storageMb ?? database.storageUsageMb;

    for (const total of totals) {
      const bucketMs = total.bucketStart.getTime();
      const row = rowsByBucket.get(bucketMs);
      if (row) {
        total.commands += row.commands;
        total.bandwidthMb += row.bandwidthMb;
        total.busyMs += row.busyMs;
        storageMb = row.storageMb;
      }

      const existed =
        database.createdAt.getTime() < bucketMs + stepMs &&
        (!database.deletedAt || database.deletedAt.getTime() >= bucketMs);
      if (existed) {
        total.storageMb += storageMb;
      }
    }
  }

  return totals.map(({ bucketStart, busyMs, ...total }) => ({
    ...total,
    bucketStart: bucketStart.toISOString(),
    avgLatencyMs: averageLatency(busyMs, total.commands),
  }));
}

export function sumUsageRows(rows: UsageRow[]) {
  const commands = rows.reduce((sum, row) => sum + row.commands, 0);
  return {
    commands,
    bandwidthMb: rows.reduce((sum, row) => sum + row.bandwidthMb, 0),
    avgLatencyMs: averageLatency(
      rows.reduce((sum, row) => sum + row.busyMs, 0),
      commands,
    ),
  };
}

/** Continues this month's average pace to the end of the month. */
export function projectPeriodTotal(used: number, activeSince: Date, now: Date, periodEnd: Date) {
  const elapsedMs = now.getTime() - activeSince.getTime();
  // Less than a day of traffic says little about a whole month.
  if (elapsedMs < dayMs) {
    return null;
  }
  return used + (used / elapsedMs) * (periodEnd.getTime() - now.getTime());
}

interface AllowanceDatabase extends UsageDatabase {
  usagePeriodStart: Date;
  commandCountMonth: number;
  bandwidthUsageMb: number;
}

/** What the workspace has used of its plan this month. Deleted databases keep counting. */
export function buildAllowance(plan: PlanPolicy, databases: AllowanceDatabase[], now: Date) {
  const periodStart = usagePeriodStart(now);
  const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  // Counters that still belong to last month are about to be reset by the worker.
  const counted = databases.filter((database) => database.usagePeriodStart >= periodStart);
  const active = databases.filter((database) => !database.deletedAt);

  const commands = counted.reduce((sum, database) => sum + database.commandCountMonth, 0);
  const bandwidthMb = counted.reduce((sum, database) => sum + database.bandwidthUsageMb, 0);
  const firstCreatedMs = Math.min(...databases.map((database) => database.createdAt.getTime()));
  const activeSince = new Date(Math.max(periodStart.getTime(), firstCreatedMs));
  const project = (used: number) =>
    databases.length > 0 ? projectPeriodTotal(used, activeSince, now, periodEnd) : null;

  return {
    period: { start: periodStart.toISOString(), end: periodEnd.toISOString() },
    plan: {
      key: plan.key,
      name: plan.name,
      overagePer100kCommandsUsd: plan.overagePer100kCommandsUsd ?? null,
    },
    overQuota: isOverQuota(plan, { commands, bandwidthMb }),
    allowance: {
      commands: { used: commands, limit: plan.monthlyCommands, projected: project(commands) },
      bandwidthMb: {
        used: bandwidthMb,
        limit: plan.monthlyBandwidthMb,
        projected: project(bandwidthMb),
      },
      storageMb: {
        used: active.reduce((sum, database) => sum + database.storageUsageMb, 0),
        limit: plan.storageMb,
      },
      databases: { used: active.length, limit: plan.maxDatabases },
    },
  };
}
