export type ProvisionDatabaseInput = {
  databaseId: string;
  slug: string;
  image: string;
  password: string;
  network: string;
  publicHost: string;
  portRange: { start: number; end: number };
  tcpEnabled?: boolean;
  tcpBindHost?: string;
  tlsEnabled?: boolean;
  tlsBindHost?: string;
  tlsPortRange?: { start: number; end: number };
  tlsPemPath?: string;
  tlsGatewayImage?: string;
  gatewayStateDir?: string;
};

export type ProvisionResult = {
  containerName: string;
  endpointHost?: string | null;
  endpointPort?: number | null;
  tlsEndpointHost?: string | null;
  tlsEndpointPort?: number | null;
  internalHost: string;
  internalPort: number;
};

export type RotateCredentialsInput = {
  databaseId: string;
  containerName?: string;
  currentPassword: string;
  nextPassword: string;
};

export type RotateCredentialsResult = {
  password: string;
};

export type ExecuteRedisCommandInput = {
  databaseId: string;
  containerName?: string;
  password: string;
  command: string;
  args: string[];
};

export type ExecuteRedisCommandResult = {
  result: unknown;
  durationMs: number;
};

export type HealthCheckInput = {
  databaseId: string;
  containerName?: string;
  password: string;
};

export type HealthCheckResult = {
  status: RuntimeStatus;
  ok: boolean;
  response: string | null;
  durationMs: number | null;
  checkedAt: string;
};

export type SnapshotResult = {
  storagePath: string;
  sizeBytes: number;
};

export type RuntimeStatus = 'ready' | 'missing' | 'stopped';

export interface ProvisioningProvider {
  createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult>;
  deleteDatabase(databaseId: string): Promise<void>;
  rotateCredentials(input: RotateCredentialsInput): Promise<RotateCredentialsResult>;
  executeCommand(input: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult>;
  checkHealth(input: HealthCheckInput): Promise<HealthCheckResult>;
  getStatus(databaseId: string): Promise<RuntimeStatus>;
  snapshot(databaseId: string): Promise<SnapshotResult>;
}
