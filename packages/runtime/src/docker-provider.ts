import { execFile } from 'node:child_process';
import { createServer } from 'node:net';
import { promisify } from 'node:util';
import { createSecret } from './secrets.js';
import type {
  ProvisioningProvider,
  ProvisionDatabaseInput,
  ProvisionResult,
  RotateCredentialsInput,
  RotateCredentialsResult,
  RuntimeStatus,
  SnapshotResult,
} from './types.js';

const execFileAsync = promisify(execFile);

function sanitizeName(input: string) {
  return input.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48);
}

async function findAvailablePort(start: number, end: number) {
  for (let port = start; port <= end; port += 1) {
    const available = await new Promise<boolean>((resolve) => {
      const server = createServer();
      server.unref();
      server.on('error', () => resolve(false));
      server.listen({ port, host: '127.0.0.1' }, () => {
        server.close(() => resolve(true));
      });
    });

    if (available) {
      return port;
    }
  }

  throw new Error(`No available port found in range ${start}-${end}.`);
}

export class DockerProvisioningProvider implements ProvisioningProvider {
  constructor(
    private readonly dockerBinary: string,
    private readonly runtimeImage: string,
  ) {}

  async createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult> {
    const port = await findAvailablePort(input.portRange.start, input.portRange.end);
    const containerName = this.containerName(input.databaseId);
    const internalHost = `${containerName}.${input.network}`;

    await execFileAsync(this.dockerBinary, [
      'run',
      '-d',
      '--name',
      containerName,
      '--network',
      input.network,
      '-p',
      `127.0.0.1:${port}:6379`,
      this.runtimeImage || input.image,
      'valkey-server',
      '--requirepass',
      input.password,
      '--appendonly',
      'yes',
      '--save',
      '60',
      '1000',
    ]);

    return {
      containerName,
      endpointHost: input.publicHost,
      endpointPort: port,
      internalHost,
      internalPort: 6379,
    };
  }

  async deleteDatabase(databaseId: string): Promise<void> {
    const containerName = this.containerName(databaseId);
    try {
      await execFileAsync(this.dockerBinary, ['rm', '-f', containerName]);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('No such container')) {
        throw error;
      }
    }
  }

  async rotateCredentials(_input: RotateCredentialsInput): Promise<RotateCredentialsResult> {
    return {
      password: createSecret('jxpwd', 18),
    };
  }

  async getStatus(databaseId: string): Promise<RuntimeStatus> {
    const containerName = this.containerName(databaseId);
    try {
      const { stdout } = await execFileAsync(this.dockerBinary, [
        'inspect',
        '-f',
        '{{.State.Status}}',
        containerName,
      ]);
      const value = stdout.trim();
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

  private containerName(databaseId: string) {
    return sanitizeName(`jostrix-${databaseId}`);
  }
}
