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

type AgentErrorPayload = {
  message?: string;
};

async function request<T>(
  baseUrl: string,
  token: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(new URL(path, baseUrl), {
    ...init,
    headers: {
      'content-type': 'application/json',
      'x-runtime-agent-token': token,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as AgentErrorPayload | null;
    throw new Error(payload?.message ?? `Runtime agent request failed with ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export class AgentProvisioningProvider implements ProvisioningProvider {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
  ) {}

  async createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult> {
    return request<ProvisionResult>(this.baseUrl, this.token, '/v1/databases', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteDatabase(databaseId: string): Promise<void> {
    await request<void>(this.baseUrl, this.token, `/v1/databases/${databaseId}`, {
      method: 'DELETE',
    });
  }

  async rotateCredentials(input: RotateCredentialsInput): Promise<RotateCredentialsResult> {
    return request<RotateCredentialsResult>(
      this.baseUrl,
      this.token,
      `/v1/databases/${input.databaseId}/rotate-credentials`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  async executeCommand(input: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult> {
    return request<ExecuteRedisCommandResult>(
      this.baseUrl,
      this.token,
      `/v1/databases/${input.databaseId}/commands`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  async checkHealth(input: HealthCheckInput): Promise<HealthCheckResult> {
    return request<HealthCheckResult>(
      this.baseUrl,
      this.token,
      `/v1/databases/${input.databaseId}/health-check`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  async getStatus(databaseId: string): Promise<RuntimeStatus> {
    const result = await request<{ status: RuntimeStatus }>(
      this.baseUrl,
      this.token,
      `/v1/databases/${databaseId}/status`,
    );
    return result.status;
  }

  async snapshot(databaseId: string): Promise<SnapshotResult> {
    return request<SnapshotResult>(this.baseUrl, this.token, `/v1/databases/${databaseId}/snapshot`, {
      method: 'POST',
    });
  }
}
