const bytesPerMb = 1024 * 1024;
/** Usage since the previous sample. Counters restart from zero whenever the engine restarts. */
export function computeUsageDelta(previous, stats) {
    const baseline = previous?.runId === stats.runId ? previous : { commands: 0, busyMicros: 0, networkBytes: 0 };
    const since = (current, before) => Math.max(0, current - before);
    const commands = since(stats.commands, baseline.commands);
    // Reading statistics also uses the network. That traffic is ours, so it is never billed.
    const networkBytes = commands > 0 ? Math.max(0, since(stats.networkBytes, baseline.networkBytes) - stats.samplingBytes) : 0;
    return {
        commands,
        busyMicros: since(stats.busyMicros, baseline.busyMicros),
        bandwidthMb: networkBytes / bytesPerMb,
    };
}
/** Combines an existing average with new measurements. */
export function mergeAverageLatency(existing, delta) {
    const commands = (existing?.commands ?? 0) + delta.commands;
    if (commands === 0) {
        return 0;
    }
    const totalMs = (existing ? existing.avgLatencyMs * existing.commands : 0) + delta.busyMicros / 1000;
    return Number((totalMs / commands).toFixed(4));
}
export function hourBucket(date) {
    const bucket = new Date(date);
    bucket.setUTCMinutes(0, 0, 0);
    return bucket;
}
export function toStorageMb(bytes) {
    return Number((bytes / bytesPerMb).toFixed(4));
}
//# sourceMappingURL=usage.js.map