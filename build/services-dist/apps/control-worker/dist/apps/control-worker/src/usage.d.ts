import type { RuntimeStats } from '@jostrix/runtime';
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
export declare function computeUsageDelta(previous: UsageCounters | null, stats: RuntimeStats): UsageDelta;
/** Combines an existing average with new measurements. */
export declare function mergeAverageLatency(existing: {
    commands: number;
    avgLatencyMs: number;
} | null, delta: Pick<UsageDelta, 'commands' | 'busyMicros'>): number;
export declare function hourBucket(date: Date): Date;
export declare function toStorageMb(bytes: number): number;
//# sourceMappingURL=usage.d.ts.map