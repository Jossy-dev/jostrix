import { describe, expect, it } from 'vitest';
import { axisTicks, describeChange, formatPercent, getUsageAlert, type UsageReport } from './usage';

function report(values: Partial<UsageReport> = {}): UsageReport {
  return {
    period: { start: '2026-12-01T00:00:00.000Z', end: '2027-01-01T00:00:00.000Z' },
    plan: { key: 'free', name: 'Free', overagePer100kCommandsUsd: null },
    overQuota: false,
    allowance: {
      commands: { used: 100_000, limit: 500_000, projected: 300_000 },
      bandwidthMb: { used: 10, limit: 1_024, projected: 30 },
      storageMb: { used: 5, limit: 128 },
      databases: { used: 1, limit: 2 },
    },
    range: '7d',
    bucketSize: 'hour',
    lastMeteredAt: null,
    totals: { commands: 0, bandwidthMb: 0, storageMb: 0, avgLatencyMs: null },
    previousTotals: null,
    points: [],
    databases: [],
    ...values,
  };
}

const { allowance } = report();
const withCommands = (used: number, projected: number | null = null) => ({
  ...allowance,
  commands: { used, limit: 500_000, projected },
});
const payAsYouGo = { key: 'usage', name: 'Usage-Based', overagePer100kCommandsUsd: 0.12 };

describe('getUsageAlert', () => {
  it('stays quiet while usage is comfortably inside the plan', () => {
    expect(getUsageAlert(report())).toBeNull();
  });

  it('explains a suspension and when it ends', () => {
    const alert = getUsageAlert(report({ overQuota: true }));
    expect(alert?.tone).toBe('danger');
    expect(alert?.description).toContain('Jan 1');
  });

  it('warns close to a limit', () => {
    expect(getUsageAlert(report({ allowance: withCommands(410_000) }))?.title).toContain('82%');
  });

  it('warns early when the current pace goes over', () => {
    const alert = getUsageAlert(report({ allowance: withCommands(200_000, 620_000) }));
    expect(alert?.description).toContain('620K of 500K');
  });

  it('never threatens suspension for commands that are billed instead', () => {
    const alert = getUsageAlert(report({ plan: payAsYouGo, allowance: withCommands(600_000) }));
    expect(alert).toMatchObject({ tone: 'info' });
    expect(alert?.description).toContain('$0.12');
  });
});

describe('describeChange', () => {
  it('compares with the previous period', () => {
    expect(describeChange(150, 100)).toBe('50% more');
    expect(describeChange(50, 100)).toBe('50% less');
    expect(describeChange(100, 100)).toBe('No change');
    expect(describeChange(2_500, 100)).toBe('25× more');
  });

  it('has nothing to say without earlier usage', () => {
    expect(describeChange(100, 0)).toBeNull();
    expect(describeChange(100, undefined)).toBeNull();
  });
});

describe('formatPercent', () => {
  it('never rounds up to a limit that was not reached', () => {
    expect(formatPercent(0.999)).toBe('99%');
    expect(formatPercent(0.001)).toBe('<1%');
    expect(formatPercent(0)).toBe('0%');
  });
});

describe('axisTicks', () => {
  it('uses round steps that cover the maximum', () => {
    expect(axisTicks(1_390)).toEqual([0, 500, 1_000, 1_500]);
    expect(axisTicks(0.052)).toEqual([0, 0.02, 0.04, 0.06]);
  });

  it('is round in the displayed unit', () => {
    expect(axisTicks(3_000, { unit: 1024 })).toEqual([0, 1024, 2048, 3072]);
  });

  it('never splits a single command', () => {
    expect(axisTicks(2, { wholeNumbers: true })).toEqual([0, 1, 2]);
  });

  it('still has an axis without data', () => {
    expect(axisTicks(0)).toEqual([0, 1]);
  });
});
