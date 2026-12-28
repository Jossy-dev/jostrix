/**
 * Reads the engine's own counters and records what was used since the last sample. This is
 * the only place usage is counted, so REST and native Redis clients are treated the same.
 */
export declare function sampleUsage(databaseId: string, now?: Date): Promise<void>;
//# sourceMappingURL=metering.d.ts.map