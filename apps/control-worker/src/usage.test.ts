import type { RuntimeStats } from '@jostrix/runtime';
import { describe, expect, it } from 'vitest';
import { computeUsageDelta, hourBucket, mergeAverageLatency } from './usage.js';

const stats: RuntimeStats = {
  runId: 'run-1',
  commands: 150,
  busyMicros: 3_000,
  networkBytes: 3 * 1024 * 1024,
  samplingBytes: 1024 * 1024,
  usedMemoryBytes: 0,
  p95LatencyMs: 0,
  p99LatencyMs: 0,
};
const previous = { runId: 'run-1', commands: 100, busyMicros: 1_000, networkBytes: 1024 * 1024 };

describe('computeUsageDelta', () => {
  it('counts everything on the first sample', () => {
    expect(computeUsageDelta(null, stats).commands).toBe(150);
  });

  it('counts only what is new and leaves out our own sampling traffic', () => {
    expect(computeUsageDelta(previous, stats)).toEqual({ commands: 50, busyMicros: 2_000, bandwidthMb: 1 });
  });

  it('starts from zero after the engine restarts', () => {
    expect(computeUsageDelta({ ...previous, runId: 'run-0', commands: 9_999 }, stats).commands).toBe(150);
  });

  it('bills nothing while a database is idle', () => {
    expect(computeUsageDelta({ ...previous, commands: 150, busyMicros: 3_000 }, stats)).toEqual({
      commands: 0,
      busyMicros: 0,
      bandwidthMb: 0,
    });
  });
});

describe('mergeAverageLatency', () => {
  it('weights the average by command count', () => {
    const delta = { commands: 10, busyMicros: 30_000 };
    expect(mergeAverageLatency({ commands: 10, avgLatencyMs: 1 }, delta)).toBe(2);
  });

  it('handles an hour without commands', () => {
    expect(mergeAverageLatency(null, { commands: 0, busyMicros: 0 })).toBe(0);
  });
});

describe('hourBucket', () => {
  it('rounds down to the hour in UTC', () => {
    expect(hourBucket(new Date('2026-01-02T03:59:59.999Z')).toISOString()).toBe('2026-01-02T03:00:00.000Z');
  });
});
