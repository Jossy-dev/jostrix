import { RuntimeError } from './errors.js';
const fixedReplies = {
    expire: 1,
    ttl: -1,
    hget: null,
    hset: 1,
    lrange: [],
    smembers: [],
    zadd: 1,
    zrange: [],
};
/** In-memory stand-in for Docker. Supports enough to exercise the UI and metering locally. */
export class MockProvisioningProvider {
    runId = `mock-${Date.now()}`;
    databases = new Map();
    createDatabase({ databaseId }) {
        this.database(databaseId);
        return Promise.resolve({
            containerName: `mock-${databaseId}`,
            endpointHost: null,
            endpointPort: null,
            tlsEndpointHost: null,
            tlsEndpointPort: null,
            internalHost: `mock-${databaseId}`,
            internalPort: 6379,
        });
    }
    deleteDatabase(databaseId) {
        this.databases.delete(databaseId);
        return Promise.resolve();
    }
    rotatePassword() {
        return Promise.resolve();
    }
    setAccess() {
        return Promise.resolve();
    }
    resizeDatabase() {
        return Promise.resolve();
    }
    executeCommand(input) {
        const database = this.database(input.databaseId);
        const command = input.command.toLowerCase();
        try {
            const result = this.reply(database, command, input.args);
            if (command !== 'ping') {
                database.commands += 1;
                database.networkBytes += JSON.stringify([input.command, input.args, result]).length;
            }
            return Promise.resolve({ result, durationMs: 1 });
        }
        catch (error) {
            return Promise.reject(error);
        }
    }
    checkHealth() {
        return Promise.resolve({
            status: 'ready',
            ok: true,
            response: 'PONG',
            durationMs: 1,
            checkedAt: new Date().toISOString(),
        });
    }
    getStatus() {
        return Promise.resolve('ready');
    }
    getStats(databaseId) {
        const { commands, networkBytes, strings } = this.database(databaseId);
        const usedMemoryBytes = [...strings].reduce((total, [key, value]) => total + key.length + value.length, 0);
        return Promise.resolve({
            runId: this.runId,
            commands,
            busyMicros: commands * 1000,
            networkBytes,
            samplingBytes: 0,
            usedMemoryBytes,
            p95LatencyMs: commands ? 1 : 0,
            p99LatencyMs: commands ? 1 : 0,
        });
    }
    database(databaseId) {
        let database = this.databases.get(databaseId);
        if (!database) {
            database = { strings: new Map(), commands: 0, networkBytes: 0 };
            this.databases.set(databaseId, database);
        }
        return database;
    }
    reply({ strings }, command, args) {
        const [key = '', value = ''] = args;
        switch (command) {
            case 'ping':
                return args[0] ?? 'PONG';
            case 'get':
                return strings.get(key) ?? null;
            case 'set':
                strings.set(key, value);
                return 'OK';
            case 'del':
                return args.filter((item) => strings.delete(item)).length;
            case 'incr': {
                const next = Number(strings.get(key) ?? 0) + 1;
                if (!Number.isInteger(next)) {
                    throw new RuntimeError('COMMAND_REJECTED', 'ERR value is not an integer or out of range');
                }
                strings.set(key, String(next));
                return next;
            }
            case 'lpush':
            case 'rpush':
            case 'sadd':
                return args.length - 1;
            default:
                if (command in fixedReplies) {
                    return fixedReplies[command];
                }
                throw new RuntimeError('COMMAND_REJECTED', `ERR unknown command '${command}'`);
        }
    }
}
//# sourceMappingURL=mock-provider.js.map