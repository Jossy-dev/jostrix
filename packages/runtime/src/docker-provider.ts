import { createServer } from 'node:net';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Redis as IORedis } from 'ioredis';
import type {
  ExecuteRedisCommandInput,
  ExecuteRedisCommandResult,
  HealthCheckInput,
  HealthCheckResult,
  ProvisionDatabaseInput,
  ProvisionResult,
  ProvisioningProvider,
  RotateCredentialsInput,
  RotateCredentialsResult,
  RuntimeStatus,
  SnapshotResult,
} from './types.js';

const execFileAsync = promisify(execFile);
type RuntimeRedisClient = InstanceType<typeof IORedis>;

type DockerInspectRecord = {
  State?: {
    Status?: string;
  };
  NetworkSettings?: {
    Networks?: Record<
      string,
      {
        IPAddress?: string;
      }
    >;
  };
};

type DockerProvisioningProviderOptions = {
  dockerBinary: string;
  runtimeImage: string;
  tlsGatewayImage?: string;
  runtimeStateDir?: string;
  defaultTcpBindHost?: string;
  defaultTlsBindHost?: string;
};

function sanitizeName(input: string) {
  return input.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48);
}

function canFallbackToConfig(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes('unknown command') ||
    message.includes('unsupported command') ||
    message.includes('wrong number of arguments')
  );
}

async function findAvailablePort(start: number, end: number, bindHost: string) {
  for (let port = start; port <= end; port += 1) {
    const available = await new Promise<boolean>((resolve) => {
      const server = createServer();
      server.unref();
      server.on('error', () => resolve(false));
      server.listen({ port, host: bindHost }, () => {
        server.close(() => resolve(true));
      });
    });

    if (available) {
      return port;
    }
  }

  throw new Error(`No available port found in range ${start}-${end} for ${bindHost}.`);
}

export class DockerProvisioningProvider implements ProvisioningProvider {
  private readonly dockerBinary: string;
  private readonly runtimeImage: string;
  private readonly tlsGatewayImage: string;
  private readonly runtimeStateDir: string;
  private readonly defaultTcpBindHost: string;
  private readonly defaultTlsBindHost: string;

  constructor(options: DockerProvisioningProviderOptions);
  constructor(dockerBinary: string, runtimeImage: string);
  constructor(
    optionsOrBinary: DockerProvisioningProviderOptions | string,
    runtimeImage?: string,
  ) {
    if (typeof optionsOrBinary === 'string') {
      this.dockerBinary = optionsOrBinary;
      this.runtimeImage = runtimeImage ?? 'valkey/valkey:8.1.5-alpine';
      this.tlsGatewayImage = 'haproxy:3.1-alpine';
      this.runtimeStateDir = path.resolve(process.cwd(), '.jostrix-runtime');
      this.defaultTcpBindHost = '127.0.0.1';
      this.defaultTlsBindHost = '0.0.0.0';
      return;
    }

    this.dockerBinary = optionsOrBinary.dockerBinary;
    this.runtimeImage = optionsOrBinary.runtimeImage;
    this.tlsGatewayImage = optionsOrBinary.tlsGatewayImage ?? 'haproxy:3.1-alpine';
    this.runtimeStateDir = path.resolve(
      optionsOrBinary.runtimeStateDir ?? path.join(process.cwd(), '.jostrix-runtime'),
    );
    this.defaultTcpBindHost = optionsOrBinary.defaultTcpBindHost ?? '127.0.0.1';
    this.defaultTlsBindHost = optionsOrBinary.defaultTlsBindHost ?? '0.0.0.0';
  }

  async createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult> {
    const containerName = this.containerName(input.databaseId);
    const volumeName = this.volumeName(input.databaseId);
    const tcpEnabled = input.tcpEnabled ?? false;
    const tcpBindHost = input.tcpBindHost ?? this.defaultTcpBindHost;
    const tlsEnabled = input.tlsEnabled ?? false;
    const tlsBindHost = input.tlsBindHost ?? this.defaultTlsBindHost;
    const tlsPortRange = input.tlsPortRange ?? input.portRange;

    const tcpPort = tcpEnabled
      ? await findAvailablePort(input.portRange.start, input.portRange.end, tcpBindHost)
      : null;
    const tlsPort = tlsEnabled
      ? await findAvailablePort(tlsPortRange.start, tlsPortRange.end, tlsBindHost)
      : null;

    const runArgs = [
      'run',
      '-d',
      '--name',
      containerName,
      '--label',
      'jostrix.managed=true',
      '--label',
      `jostrix.database_id=${input.databaseId}`,
      '--restart',
      'unless-stopped',
      '--network',
      input.network,
      '--volume',
      `${volumeName}:/data`,
    ];

    if (tcpPort != null) {
      runArgs.push('-p', `${tcpBindHost}:${tcpPort}:6379`);
    }

    runArgs.push(
      this.runtimeImage || input.image,
      'valkey-server',
      '--requirepass',
      input.password,
      '--appendonly',
      'yes',
      '--save',
      '60',
      '1000',
    );

    try {
      await execFileAsync(this.dockerBinary, runArgs);

      if (tlsEnabled && tlsPort != null) {
        await this.createTlsGateway({
          databaseId: input.databaseId,
          containerName,
          network: input.network,
          bindHost: tlsBindHost,
          port: tlsPort,
          tlsGatewayImage: input.tlsGatewayImage ?? this.tlsGatewayImage,
          gatewayStateDir: input.gatewayStateDir ?? this.runtimeStateDir,
          ...(input.tlsPemPath ? { tlsPemPath: input.tlsPemPath } : {}),
        });
      }
    } catch (error) {
      await this.bestEffortCleanup(input.databaseId);
      throw error;
    }

    return {
      containerName,
      endpointHost: tcpPort != null ? input.publicHost : null,
      endpointPort: tcpPort,
      tlsEndpointHost: tlsPort != null ? input.publicHost : null,
      tlsEndpointPort: tlsPort,
      internalHost: containerName,
      internalPort: 6379,
    };
  }

  async deleteDatabase(databaseId: string): Promise<void> {
    const containerName = this.containerName(databaseId);
    const volumeName = this.volumeName(databaseId);

    try {
      await execFileAsync(this.dockerBinary, ['rm', '-f', containerName]);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('No such container')) {
        throw error;
      }
    }

    try {
      await execFileAsync(this.dockerBinary, ['rm', '-f', this.tlsGatewayContainerName(databaseId)]);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('No such container')) {
        throw error;
      }
    }

    try {
      await execFileAsync(this.dockerBinary, ['volume', 'rm', '-f', volumeName]);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('No such volume')) {
        throw error;
      }
    }

    await this.removeGatewayState(databaseId);
  }

  async rotateCredentials(input: RotateCredentialsInput): Promise<RotateCredentialsResult> {
    const client = await this.connectToDatabaseRuntime(
      this.runtimeConnectionInput(input.databaseId, input.currentPassword, input.containerName),
    );

    try {
      try {
        await client.call('ACL', 'SETUSER', 'default', 'on', `>${input.nextPassword}`);
      } catch (error) {
        if (!canFallbackToConfig(error)) {
          throw error;
        }

        await client.call('CONFIG', 'SET', 'requirepass', input.nextPassword);
      }

      return {
        password: input.nextPassword,
      };
    } finally {
      await this.safeQuit(client);
    }
  }

  async executeCommand(input: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult> {
    const client = await this.connectToDatabaseRuntime(
      this.runtimeConnectionInput(input.databaseId, input.password, input.containerName),
    );

    try {
      const startedAt = performance.now();
      const result = await client.call(input.command.toUpperCase(), ...input.args);
      const durationMs = Number((performance.now() - startedAt).toFixed(2));

      return {
        result,
        durationMs,
      };
    } finally {
      await this.safeQuit(client);
    }
  }

  async checkHealth(input: HealthCheckInput): Promise<HealthCheckResult> {
    const status = await this.getStatus(input.databaseId);
    const checkedAt = new Date().toISOString();

    if (status !== 'ready') {
      return {
        status,
        ok: false,
        response: null,
        durationMs: null,
        checkedAt,
      };
    }

    try {
      const client = await this.connectToDatabaseRuntime(
        this.runtimeConnectionInput(input.databaseId, input.password, input.containerName),
      );

      try {
        const startedAt = performance.now();
        const response = await client.ping();
        const durationMs = Number((performance.now() - startedAt).toFixed(2));

        return {
          status,
          ok: response === 'PONG',
          response,
          durationMs,
          checkedAt,
        };
      } finally {
        await this.safeQuit(client);
      }
    } catch {
      return {
        status,
        ok: false,
        response: null,
        durationMs: null,
        checkedAt,
      };
    }
  }

  async getStatus(databaseId: string): Promise<RuntimeStatus> {
    const containerName = this.containerName(databaseId);
    try {
      const inspect = await this.inspectContainer(containerName);
      const value = inspect.State?.Status?.trim();

      if (value === 'running') {
        return 'ready';
      }

      return value ? 'stopped' : 'missing';
    } catch {
      return 'missing';
    }
  }

  async snapshot(databaseId: string): Promise<SnapshotResult> {
    return {
      storagePath: `/var/lib/jostrix/snapshots/${databaseId}.rdb`,
      sizeBytes: 0,
    };
  }

  private async createTlsGateway({
    databaseId,
    containerName,
    network,
    bindHost,
    port,
    tlsPemPath,
    tlsGatewayImage,
    gatewayStateDir,
  }: {
    databaseId: string;
    containerName: string;
    network: string;
    bindHost: string;
    port: number;
    tlsPemPath?: string;
    tlsGatewayImage: string;
    gatewayStateDir: string;
  }) {
    if (!tlsPemPath) {
      throw new Error('REDIS_TLS_PEM_PATH must be configured before TLS Redis endpoints can be enabled.');
    }

    const resolvedPemPath = path.resolve(tlsPemPath);
    await access(resolvedPemPath);

    const gatewayDir = this.gatewayStateDirectory(databaseId, gatewayStateDir);
    const gatewayPemPath = path.join(gatewayDir, 'server.pem');
    const configPath = path.join(gatewayDir, 'haproxy.cfg');

    await mkdir(gatewayDir, { recursive: true });
    await this.materializePem(resolvedPemPath, gatewayPemPath);
    await writeFile(configPath, this.buildTlsGatewayConfig(containerName), 'utf8');

    await execFileAsync(this.dockerBinary, [
      'run',
      '-d',
      '--name',
      this.tlsGatewayContainerName(databaseId),
      '--label',
      'jostrix.managed=true',
      '--label',
      `jostrix.database_id=${databaseId}`,
      '--label',
      'jostrix.gateway=tls',
      '--restart',
      'unless-stopped',
      '--network',
      network,
      '-p',
      `${bindHost}:${port}:6379`,
      '-v',
      `${configPath}:/usr/local/etc/haproxy/haproxy.cfg:ro`,
      '-v',
      `${gatewayPemPath}:/usr/local/etc/haproxy/certs/server.pem:ro`,
      tlsGatewayImage,
    ]);
  }

  private buildTlsGatewayConfig(containerName: string) {
    return `
global
  log stdout format raw local0
  maxconn 2048

defaults
  mode tcp
  log global
  timeout connect 5s
  timeout client 1m
  timeout server 1m

frontend redis_tls_in
  bind *:6379 ssl crt /usr/local/etc/haproxy/certs/server.pem
  default_backend redis_runtime

backend redis_runtime
  option tcp-check
  server redis ${containerName}:6379 check
`.trimStart();
  }

  private async materializePem(sourcePemPath: string, targetPemPath: string) {
    const contents = await readFile(sourcePemPath, 'utf8');
    await writeFile(targetPemPath, contents, { mode: 0o600 });
  }

  private async bestEffortCleanup(databaseId: string) {
    try {
      await this.deleteDatabase(databaseId);
    } catch {
      // Cleanup is best-effort when provisioning fails mid-flight.
    }
  }

  private async removeGatewayState(databaseId: string) {
    await rm(this.gatewayStateDirectory(databaseId, this.runtimeStateDir), {
      recursive: true,
      force: true,
    });
  }

  private async inspectContainer(containerName: string): Promise<DockerInspectRecord> {
    const { stdout } = await execFileAsync(this.dockerBinary, ['inspect', containerName]);
    const records = JSON.parse(stdout) as DockerInspectRecord[];
    const record = records[0];

    if (!record) {
      throw new Error(`Container ${containerName} could not be inspected.`);
    }

    return record;
  }

  private async resolveContainerAddress(containerName: string) {
    const inspect = await this.inspectContainer(containerName);
    const networks = inspect.NetworkSettings?.Networks ?? {};
    const firstNetwork = Object.values(networks)[0];
    const ipAddress = firstNetwork?.IPAddress;

    if (!ipAddress) {
      throw new Error(`Container ${containerName} does not have a reachable runtime address.`);
    }

    return ipAddress;
  }

  private async connectToDatabaseRuntime({
    databaseId,
    containerName,
    password,
  }: {
    databaseId: string;
    containerName?: string;
    password: string;
  }) {
    const resolvedContainerName = containerName ?? this.containerName(databaseId);
    const host = await this.resolveContainerAddress(resolvedContainerName);
    const client = new IORedis({
      host,
      port: 6379,
      password,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableReadyCheck: false,
      connectTimeout: 5_000,
    });

    client.on('error', () => {
      // Avoid unhandled ioredis error events from crashing the host process.
    });

    await client.connect();
    return client;
  }

  private runtimeConnectionInput(databaseId: string, password: string, containerName?: string) {
    return {
      databaseId,
      password,
      ...(containerName ? { containerName } : {}),
    };
  }

  private async safeQuit(client: Pick<RuntimeRedisClient, 'quit'>) {
    try {
      await client.quit();
    } catch {
      // The runtime connection is best-effort and may already be closed.
    }
  }

  private containerName(databaseId: string) {
    return sanitizeName(`jostrix-${databaseId}`);
  }

  private tlsGatewayContainerName(databaseId: string) {
    return sanitizeName(`jostrix-tls-${databaseId}`);
  }

  private volumeName(databaseId: string) {
    return sanitizeName(`jostrix-data-${databaseId}`);
  }

  private gatewayStateDirectory(databaseId: string, baseDir: string) {
    return path.resolve(baseDir, 'gateways', databaseId);
  }
}
