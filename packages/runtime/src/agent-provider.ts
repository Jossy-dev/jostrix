import { isRuntimeErrorCode, RuntimeError } from './errors.js';
import type {
  ExecuteRedisCommandInput,
  ExecuteRedisCommandResult,
  HealthCheckResult,
  ProvisionDatabaseInput,
  ProvisionResult,
  ProvisioningProvider,
  RuntimeStats,
  RuntimeStatus,
} from './types.js';

interface AgentErrorPayload {
  code?: unknown;
  message?: string;
}

/** Talks to the runtime agent, the only service that is allowed to control Docker. */
export class AgentProvisioningProvider implements ProvisioningProvider {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
  ) {}

  createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult> {
    return this.request('POST', '/v1/databases', input);
  }

  async deleteDatabase(databaseId: string): Promise<void> {
    await this.request('DELETE', this.databasePath(databaseId));
  }

  async rotatePassword(databaseId: string, password: string): Promise<void> {
    await this.request('PUT', this.databasePath(databaseId, 'password'), { password });
  }

  async setAccess(databaseId: string, enabled: boolean): Promise<void> {
    await this.request('PUT', this.databasePath(databaseId, 'access'), { enabled });
  }

  async resizeDatabase(databaseId: string, memoryMb: number): Promise<void> {
    await this.request('PUT', this.databasePath(databaseId, 'size'), { memoryMb });
  }

  executeCommand({ databaseId, command, args }: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult> {
    return this.request('POST', this.databasePath(databaseId, 'commands'), { command, args });
  }

  checkHealth(databaseId: string): Promise<HealthCheckResult> {
    return this.request('GET', this.databasePath(databaseId, 'health'));
  }

  async getStatus(databaseId: string): Promise<RuntimeStatus> {
    const { status } = await this.request<{ status: RuntimeStatus }>(
      'GET',
      this.databasePath(databaseId, 'status'),
    );
    return status;
  }

  getStats(databaseId: string): Promise<RuntimeStats> {
    return this.request('GET', this.databasePath(databaseId, 'stats'));
  }

  private databasePath(databaseId: string, action?: string) {
    const path = `/v1/databases/${encodeURIComponent(databaseId)}`;
    return action ? `${path}/${action}` : path;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response;

    try {
      response = await fetch(new URL(path, this.baseUrl), {
        method,
        headers: {
          'x-runtime-agent-token': this.token,
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(150_000),
      });
    } catch (error) {
      throw new RuntimeError('RUNTIME_UNAVAILABLE', 'The runtime agent could not be reached.', {
        cause: error,
      });
    }

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as AgentErrorPayload;
      throw new RuntimeError(
        isRuntimeErrorCode(payload.code) ? payload.code : 'RUNTIME_UNAVAILABLE',
        payload.message ?? `The runtime agent answered with status ${response.status}.`,
      );
    }

    return (response.status === 204 ? undefined : await response.json()) as T;
  }
}
