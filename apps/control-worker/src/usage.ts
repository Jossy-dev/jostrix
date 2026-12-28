import type { RuntimeStats } from '@jostrix/runtime';

const bytesPerMb = 1024 * 1024;

export interface UsageCounters {
  runId: string;
  commands: number;
  busyMicros: number;
  networkBytes: number;
}

export interface UsageDelta {
  commands: number;
  busyMicros: number;
  bandwidthMb: number;
}

/** Usage since the previous sample. Counters restart from zero whenever the engine restarts. */
export function computeUsageDelta(previous: UsageCounters | null, stats: RuntimeStats): UsageDelta {
  const baseline =
    previous?.runId === stats.runId ? previous : { commands: 0, busyMicros: 0, networkBytes: 0 };
  const since = (current: number, before: number) => Math.max(0, current - before);

  const commands = since(stats.commands, baseline.commands);
  // Reading statistics also uses the network. That traffic is ours, so it is never billed.
  const networkBytes =
    commands > 0 ? Math.max(0, since(stats.networkBytes, baseline.networkBytes) - stats.samplingBytes) : 0;

  return {
    commands,
    busyMicros: since(stats.busyMicros, baseline.busyMicros),
    bandwidthMb: networkBytes / bytesPerMb,
  };
}

/** Combines an existing average with new measurements. */
export function mergeAverageLatency(
  existing: { commands: number; avgLatencyMs: number } | null,
  delta: Pick<UsageDelta, 'commands' | 'busyMicros'>,
) {
  const commands = (existing?.commands ?? 0) + delta.commands;
  if (commands === 0) {
    return 0;
  }
  const totalMs = (existing ? existing.avgLatencyMs * existing.commands : 0) + delta.busyMicros / 1000;
  return Number((totalMs / commands).toFixed(4));
}

export function hourBucket(date: Date) {
  const bucket = new Date(date);
  bucket.setUTCMinutes(0, 0, 0);
  return bucket;
}

export function toStorageMb(bytes: number) {
  return Number((bytes / bytesPerMb).toFixed(4));
}
