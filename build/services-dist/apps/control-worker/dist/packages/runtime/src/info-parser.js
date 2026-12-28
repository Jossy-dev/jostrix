/** Connection setup, housekeeping and backup commands that customers are not metered for. */
const unmeteredCommands = new Set([
    'acl',
    'auth',
    'client',
    'config',
    'hello',
    'info',
    'latency',
    'ping',
    'psync',
    'quit',
    'replconf',
    'reset',
    'select',
    'sync',
]);
function parseInfoFields(info) {
    const fields = new Map();
    for (const line of info.split(/\r?\n/)) {
        const separator = line.indexOf(':');
        if (separator > 0 && !line.startsWith('#')) {
            fields.set(line.slice(0, separator), line.slice(separator + 1));
        }
    }
    return fields;
}
function parsePairs(value) {
    return new Map(value.split(',').map((pair) => {
        const [key = '', raw = '0'] = pair.split('=');
        return [key, Number(raw)];
    }));
}
/** `config|get` and `client|setinfo` belong to their container command. */
function isMetered(commandName) {
    return !unmeteredCommands.has(commandName.split('|')[0] ?? commandName);
}
export function parseRuntimeStats(info) {
    const fields = parseInfoFields(info);
    const numberField = (name) => Number(fields.get(name) ?? 0);
    const hasKeys = [...fields.keys()].some((field) => /^db\d+$/.test(field));
    let commands = 0;
    let busyMicros = 0;
    let weightedP95 = 0;
    let weightedP99 = 0;
    for (const [field, value] of fields) {
        if (!field.startsWith('cmdstat_')) {
            continue;
        }
        const name = field.slice('cmdstat_'.length);
        if (!isMetered(name)) {
            continue;
        }
        const stats = parsePairs(value);
        const calls = stats.get('calls') ?? 0;
        commands += calls;
        busyMicros += stats.get('usec') ?? 0;
        // The engine reports percentiles per command, so weight them by call volume.
        const percentiles = parsePairs(fields.get(`latency_percentiles_usec_${name}`) ?? '');
        weightedP95 += (percentiles.get('p95') ?? 0) * calls;
        weightedP99 += (percentiles.get('p99') ?? 0) * calls;
    }
    const toMilliseconds = (weightedMicros) => commands > 0 ? Number((weightedMicros / commands / 1000).toFixed(4)) : 0;
    return {
        runId: fields.get('run_id') ?? '',
        commands,
        busyMicros,
        // The engine's totals include the daily backup, which it sends as replication traffic.
        networkBytes: numberField('total_net_input_bytes') +
            numberField('total_net_output_bytes') -
            numberField('total_net_repl_input_bytes') -
            numberField('total_net_repl_output_bytes'),
        samplingBytes: Buffer.byteLength(info),
        // An empty database still reports some internal memory, which is not customer data.
        usedMemoryBytes: hasKeys ? numberField('used_memory_dataset') : 0,
        p95LatencyMs: toMilliseconds(weightedP95),
        p99LatencyMs: toMilliseconds(weightedP99),
    };
}
//# sourceMappingURL=info-parser.js.map