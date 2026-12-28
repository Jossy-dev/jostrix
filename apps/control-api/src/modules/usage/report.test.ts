import { describe, expect, it } from 'vitest';
import { planCatalog } from '@jostrix/config';
import {
  buildAllowance,
  buildUsagePoints,
  groupRowsByDatabase,
  projectPeriodTotal,
  resolveUsageWindow,
  sumUsageRows,
  type UsageRow,
} from './report.js';

const now = new Date('2026-12-11T10:30:00.000Z');
const row = (databaseId: string, bucket: string, values: Partial<UsageRow> = {}): UsageRow => ({
  databaseId,
  bucket: new Date(bucket),
  commands: 0,
  bandwidthMb: 0,
  storageMb: 0,
  busyMs: 0,
  ...values,
});
const database = (id: string, values = {}) => ({
  id,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  deletedAt: null as Date | null,
  storageUsageMb: 0,
  usagePeriodStart: new Date('2026-12-01T00:00:00.000Z'),
  commandCountMonth: 0,
  bandwidthUsageMb: 0,
  ...values,
});

describe('resolveUsageWindow', () => {
  it('ends with the current hour and compares with the same stretch before it', () => {
    const window = resolveUsageWindow('24h', now);
    expect(window.buckets).toHaveLength(24);
    expect(window.from.toISOString()).toBe('2026-12-10T11:00:00.000Z');
    expect(window.buckets.at(-1)?.toISOString()).toBe('2026-12-11T10:00:00.000Z');
    expect(window.previous?.to.toISOString()).toBe('2026-12-10T10:30:00.000Z');
  });

  it('uses whole days for long ranges, and has nothing to compare 90 days with', () => {
    const window = resolveUsageWindow('90d', now);
    expect(window.buckets.at(-1)?.toISOString()).toBe('2026-12-11T00:00:00.000Z');
    expect(window.previous).toBeNull();
  });
});

describe('buildUsagePoints', () => {
  const window = resolveUsageWindow('24h', now);

  it('adds databases together, fills quiet hours, and weights latency by commands', () => {
    const rows = [
      row('a', '2026-12-11T10:00:00.000Z', { commands: 90, busyMs: 9 }),
      row('b', '2026-12-11T10:00:00.000Z', { commands: 10, busyMs: 11 }),
    ];
    const points = buildUsagePoints(window, [database('a'), database('b')], groupRowsByDatabase(rows));
    expect(points).toHaveLength(24);
    expect(points.at(-1)).toMatchObject({ commands: 100, avgLatencyMs: 0.2 });
    expect(points.at(-2)).toMatchObject({ commands: 0, avgLatencyMs: null });
    expect(sumUsageRows(rows)).toMatchObject({ commands: 100, avgLatencyMs: 0.2 });
  });

  it('keeps counting the storage of a database that is no longer sampled', () => {
    const rows = [row('a', '2026-12-11T06:00:00.000Z', { storageMb: 12 })];
    const points = buildUsagePoints(window, [database('a')], groupRowsByDatabase(rows));
    expect(points.at(-1)?.storageMb).toBe(12);
  });

  it('counts storage only while a database existed', () => {
    const lived = database('a', {
      createdAt: new Date('2026-12-11T07:15:00.000Z'),
      deletedAt: new Date('2026-12-11T08:15:00.000Z'),
      storageUsageMb: 5,
    });
    const points = buildUsagePoints(window, [lived], new Map());
    expect(points.slice(-5).map((point) => point.storageMb)).toEqual([0, 5, 5, 0, 0]);
  });
});

describe('projectPeriodTotal', () => {
  const start = new Date('2026-12-01T00:00:00.000Z');
  const end = new Date('2027-01-01T00:00:00.000Z');

  it('continues the average pace to the end of the month', () => {
    expect(projectPeriodTotal(100, start, new Date('2026-12-11T00:00:00.000Z'), end)).toBeCloseTo(310);
  });

  it('does not guess from less than a day of traffic', () => {
    expect(projectPeriodTotal(100, start, new Date('2026-12-01T12:00:00.000Z'), end)).toBeNull();
  });
});

describe('buildAllowance', () => {
  it('counts deleted databases towards the month but not towards storage or slots', () => {
    const result = buildAllowance(
      planCatalog.free,
      [
        database('a', { commandCountMonth: 300_000, storageUsageMb: 10 }),
        database('b', { commandCountMonth: 200_000, storageUsageMb: 7, deletedAt: now }),
      ],
      now,
    );
    expect(result.overQuota).toBe(true);
    expect(result.allowance.commands).toMatchObject({ used: 500_000, limit: 500_000 });
    expect(result.allowance.storageMb.used).toBe(10);
    expect(result.allowance.databases.used).toBe(1);
    expect(result.period.end).toBe('2027-01-01T00:00:00.000Z');
  });

  it("ignores last month's counters until the worker resets them", () => {
    const stale = database('a', {
      commandCountMonth: 900_000,
      usagePeriodStart: new Date('2026-11-01T00:00:00.000Z'),
    });
    expect(buildAllowance(planCatalog.free, [stale], now)).toMatchObject({
      overQuota: false,
      allowance: { commands: { used: 0 } },
    });
  });

  it('has no projection for a workspace without databases', () => {
    expect(buildAllowance(planCatalog.free, [], now).allowance.commands.projected).toBeNull();
  });
});
