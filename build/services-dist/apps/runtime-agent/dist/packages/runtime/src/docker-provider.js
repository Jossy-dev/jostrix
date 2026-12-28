import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ConnectionPool } from './connection-pool.js';
import { RuntimeError } from './errors.js';
import { parseRuntimeStats } from './info-parser.js';
import { agentUsername, buildAclFile, buildServerConfig, containerMemoryMb, deriveAgentPassword, plaintextPort, startScript, tlsPort, } from './runtime-config.js';
import { sha256 } from './secrets.js';
const execFileAsync = promisify(execFile);
const managedLabel = 'jostrix.managed=true';
const startupTimeoutMs = 20_000;
function errorText(error) {
    if (error instanceof Error) {
        const stderr = 'stderr' in error && typeof error.stderr === 'string' ? error.stderr : '';
        return `${error.message}\n${stderr}`;
    }
    return String(error);
}
export class DockerProvisioningProvider {
    options;
    pool;
    /** Creations run one at a time so that two databases never pick the same port. */
    creationQueue = Promise.resolve();
    constructor(options) {
        this.options = options;
        this.pool = new ConnectionPool((databaseId) => this.resolveAddress(databaseId));
    }
    async createDatabase(input) {
        const creation = this.creationQueue.then(() => this.createContainer(input));
        this.creationQueue = creation.catch(() => undefined);
        const hostPort = await creation;
        await this.waitUntilReady(input.databaseId);
        const tls = Boolean(this.options.tlsCertDir);
        return {
            containerName: this.containerName(input.databaseId),
            endpointHost: tls ? null : this.options.publicHost,
            endpointPort: tls ? null : hostPort,
            tlsEndpointHost: tls ? this.options.publicHost : null,
            tlsEndpointPort: tls ? hostPort : null,
            internalHost: this.containerName(input.databaseId),
            internalPort: plaintextPort,
        };
    }
    async deleteDatabase(databaseId) {
        this.pool.release(databaseId);
        await this.removeContainer(databaseId);
        await this.docker(['volume', 'rm', '--force', this.volumeName(databaseId)]);
    }
    async rotatePassword(databaseId, password) {
        await this.updateCustomerAccess(databaseId, ['resetpass', `#${sha256(password)}`]);
    }
    async setAccess(databaseId, enabled) {
        await this.updateCustomerAccess(databaseId, [enabled ? 'on' : 'off']);
    }
    async resizeDatabase(databaseId, memoryMb) {
        const client = await this.pool.get(databaseId);
        await this.docker(['update', ...this.memoryArgs(memoryMb), this.containerName(databaseId)]);
        await client.config('SET', 'maxmemory', `${memoryMb}mb`);
        await client.config('REWRITE');
    }
    async executeCommand(input) {
        const client = await this.pool.get(input.databaseId);
        const startedAt = performance.now();
        try {
            const result = await client.call(input.command, ...input.args);
            return { result, durationMs: Number((performance.now() - startedAt).toFixed(3)) };
        }
        catch (error) {
            if (error instanceof Error && error.name === 'ReplyError') {
                throw new RuntimeError('COMMAND_REJECTED', error.message, { cause: error });
            }
            this.pool.release(input.databaseId);
            throw new RuntimeError('RUNTIME_UNAVAILABLE', 'The database did not answer in time.', {
                cause: error,
            });
        }
    }
    async checkHealth(databaseId) {
        const status = await this.getStatus(databaseId);
        const checkedAt = new Date().toISOString();
        if (status === 'ready') {
            try {
                const { result, durationMs } = await this.executeCommand({ databaseId, command: 'PING', args: [] });
                return { status, ok: result === 'PONG', response: String(result), durationMs, checkedAt };
            }
            catch {
                // Reported below as an unhealthy result rather than as a failure of the check itself.
            }
        }
        return { status, ok: false, response: null, durationMs: null, checkedAt };
    }
    async getStatus(databaseId) {
        const container = await this.inspect(databaseId);
        if (!container) {
            return 'missing';
        }
        return container.State.Status === 'running' ? 'ready' : 'stopped';
    }
    async getStats(databaseId) {
        const client = await this.pool.get(databaseId);
        return parseRuntimeStats(await client.info('server', 'memory', 'stats', 'commandstats', 'latencystats', 'keyspace'));
    }
    /** Makes every running database re-read the certificate files after a renewal. */
    async reloadCertificates() {
        if (!this.options.tlsCertDir) {
            return { reloaded: 0, failed: 0 };
        }
        const ids = await this.listContainers('{{.Label "jostrix.database_id"}}', ['status=running']);
        const results = await Promise.allSettled(ids.map(async (databaseId) => {
            const client = await this.pool.get(databaseId);
            await client.call('CONFIG', 'SET', 'tls-cert-file', '/tls/tls.crt', 'tls-key-file', '/tls/tls.key');
        }));
        const failed = results.filter((result) => result.status === 'rejected').length;
        return { reloaded: results.length - failed, failed };
    }
    async checkReadiness() {
        await this.docker(['network', 'inspect', '--format', '{{.Id}}', this.options.network]);
    }
    close() {
        this.pool.close();
    }
    async createContainer(input) {
        const existing = await this.inspect(input.databaseId);
        if (existing) {
            const port = this.publishedPort(existing);
            if (port) {
                await this.docker(['start', this.containerName(input.databaseId)]);
                return port;
            }
            await this.removeContainer(input.databaseId);
        }
        const { start, end } = this.options.portRange;
        const usedPorts = new Set((await this.listContainers('{{.Label "jostrix.port"}}')).map(Number));
        for (let port = start; port <= end; port += 1) {
            if (usedPorts.has(port)) {
                continue;
            }
            try {
                await this.docker(this.runArgs(input, port), {
                    JOSTRIX_ACL: buildAclFile(input.password, this.agentPassword(input.databaseId)),
                    JOSTRIX_CONFIG: buildServerConfig({
                        memoryMb: input.memoryMb,
                        tlsEnabled: Boolean(this.options.tlsCertDir),
                    }),
                });
                return port;
            }
            catch (error) {
                await this.removeContainer(input.databaseId);
                // Something outside JoStrix is using this port, so try the next one.
                if (!/port is already allocated|address already in use|ports are not available/i.test(errorText(error))) {
                    throw error;
                }
            }
        }
        throw new RuntimeError('NO_CAPACITY', 'This host has no free database ports left.');
    }
    runArgs(input, port) {
        const { bindHost, cgroupParent, image, network, tlsCertDir } = this.options;
        return [
            'run',
            '--detach',
            '--name',
            this.containerName(input.databaseId),
            '--label',
            managedLabel,
            '--label',
            `jostrix.database_id=${input.databaseId}`,
            '--label',
            `jostrix.port=${port}`,
            '--restart',
            'unless-stopped',
            '--network',
            network,
            '--publish',
            `${bindHost}:${port}:${tlsCertDir ? tlsPort : plaintextPort}`,
            '--volume',
            `${this.volumeName(input.databaseId)}:/data`,
            ...(tlsCertDir ? ['--volume', `${tlsCertDir}:/tls:ro`] : []),
            ...(cgroupParent ? ['--cgroup-parent', cgroupParent] : []),
            '--user',
            'valkey:valkey',
            '--read-only',
            '--cap-drop',
            'ALL',
            '--security-opt',
            'no-new-privileges',
            // Under memory pressure a customer database goes before the control plane or other apps.
            '--oom-score-adj',
            '500',
            '--pids-limit',
            '64',
            '--cpus',
            '0.5',
            ...this.memoryArgs(input.memoryMb),
            '--log-opt',
            'max-size=5m',
            '--log-opt',
            'max-file=2',
            // Values come from the CLI's environment so that they never appear in process lists.
            '--env',
            'JOSTRIX_ACL',
            '--env',
            'JOSTRIX_CONFIG',
            '--entrypoint',
            'sh',
            image,
            '-c',
            startScript,
        ];
    }
    memoryArgs(memoryMb) {
        const limit = containerMemoryMb(memoryMb);
        return ['--memory', `${limit}m`, '--memory-swap', `${limit * 2}m`];
    }
    async updateCustomerAccess(databaseId, rules) {
        const client = await this.pool.get(databaseId);
        await client.call('ACL', 'SETUSER', 'default', ...rules);
        await client.call('ACL', 'SAVE');
        await client.call('CLIENT', 'KILL', 'USER', 'default');
    }
    async waitUntilReady(databaseId) {
        const deadline = Date.now() + startupTimeoutMs;
        let lastError;
        while (Date.now() < deadline) {
            try {
                const { result } = await this.executeCommand({ databaseId, command: 'PING', args: [] });
                if (result === 'PONG') {
                    return;
                }
            }
            catch (error) {
                lastError = error;
            }
            await new Promise((resolve) => setTimeout(resolve, 250));
        }
        throw new RuntimeError('RUNTIME_UNAVAILABLE', 'The database started but never became ready.', {
            cause: lastError,
        });
    }
    async resolveAddress(databaseId) {
        const credentials = { username: agentUsername, password: this.agentPassword(databaseId) };
        if (this.options.connectVia === 'network') {
            return { host: this.containerName(databaseId), port: plaintextPort, ...credentials };
        }
        const container = await this.inspect(databaseId);
        const port = container ? this.publishedPort(container) : null;
        if (!port) {
            throw new RuntimeError('DATABASE_NOT_FOUND', 'The database is not running on this host.');
        }
        // The published port speaks TLS when a certificate is configured. Its name is the public
        // host rather than loopback, and the traffic never leaves this machine.
        const tls = this.options.tlsCertDir ? { tls: { rejectUnauthorized: false } } : {};
        return { host: '127.0.0.1', port, ...credentials, ...tls };
    }
    publishedPort(container) {
        const bindings = Object.values(container.HostConfig.PortBindings ?? {});
        const port = Number(bindings[0]?.[0]?.HostPort);
        return Number.isInteger(port) && port > 0 ? port : null;
    }
    async inspect(databaseId) {
        try {
            const output = await this.docker(['container', 'inspect', this.containerName(databaseId)]);
            return JSON.parse(output)[0] ?? null;
        }
        catch (error) {
            if (/no such container/i.test(errorText(error))) {
                return null;
            }
            throw error;
        }
    }
    async listContainers(format, filters = []) {
        const output = await this.docker([
            'ps',
            '--all',
            '--filter',
            `label=${managedLabel}`,
            ...filters.flatMap((filter) => ['--filter', filter]),
            '--format',
            format,
        ]);
        return output.split('\n').filter(Boolean);
    }
    async removeContainer(databaseId) {
        try {
            await this.docker(['rm', '--force', this.containerName(databaseId)]);
        }
        catch (error) {
            if (!/no such container/i.test(errorText(error))) {
                throw error;
            }
        }
    }
    async docker(args, env = {}) {
        const { stdout } = await execFileAsync(this.options.dockerBinary, args, {
            env: { ...process.env, ...env },
            timeout: 120_000,
            maxBuffer: 4 * 1024 * 1024,
        });
        return stdout.trim();
    }
    agentPassword(databaseId) {
        return deriveAgentPassword(this.options.adminSecret, databaseId);
    }
    containerName(databaseId) {
        return `jostrix-db-${databaseId}`;
    }
    volumeName(databaseId) {
        return `jostrix-data-${databaseId}`;
    }
}
//# sourceMappingURL=docker-provider.js.map