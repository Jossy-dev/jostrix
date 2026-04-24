import type {
  ExecuteRedisCommandInput,
  ExecuteRedisCommandResult,
  HealthCheckInput,
  HealthCheckResult,
  ProvisioningProvider,
  ProvisionDatabaseInput,
  ProvisionResult,
  RotateCredentialsInput,
  RotateCredentialsResult,
  RuntimeStatus,
  SnapshotResult,
} from './types.js';

export class MockProvisioningProvider implements ProvisioningProvider {
  async createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult> {
    return {
      containerName: `mock-${input.databaseId}`,
      endpointHost: null,
      endpointPort: null,
      internalHost: `${input.slug}.mock`,
      internalPort: 6379,
    };
  }

  async deleteDatabase(): Promise<void> {}

  async rotateCredentials(input: RotateCredentialsInput): Promise<RotateCredentialsResult> {
    return { password: input.nextPassword };
  }

  async executeCommand(input: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult> {
    const command = input.command.toLowerCase();

    switch (command) {
      case 'ping':
        return { result: input.args[0] ?? 'PONG', durationMs: 1 };
      case 'get':
        return { result: null, durationMs: 1 };
      case 'set':
        return { result: 'OK', durationMs: 1 };
      case 'del':
        return { result: 1, durationMs: 1 };
      case 'expire':
        return { result: 1, durationMs: 1 };
      case 'ttl':
        return { result: -1, durationMs: 1 };
      case 'hget':
        return { result: null, durationMs: 1 };
      case 'hset':
        return { result: 1, durationMs: 1 };
      case 'lpush':
      case 'rpush':
      case 'sadd':
        return { result: input.args.length - 1, durationMs: 1 };
      case 'lrange':
      case 'smembers':
      case 'zrange':
        return { result: [], durationMs: 1 };
      case 'zadd':
        return { result: 1, durationMs: 1 };
      case 'incr':
        return { result: 1, durationMs: 1 };
      default:
        return { result: `MOCK:${input.command.toUpperCase()}`, durationMs: 1 };
    }
  }

  async checkHealth(_input: HealthCheckInput): Promise<HealthCheckResult> {
    return {
      status: 'ready',
      ok: true,
      response: 'PONG',
      durationMs: 1,
      checkedAt: new Date().toISOString(),
    };
  }

  async getStatus(): Promise<RuntimeStatus> {
    return 'ready';
  }

  async snapshot(databaseId: string): Promise<SnapshotResult> {
    return {
      storagePath: `/mock/${databaseId}.rdb`,
      sizeBytes: 0,
    };
  }
}
