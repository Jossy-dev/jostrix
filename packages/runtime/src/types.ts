export type ProvisionDatabaseInput = {
  databaseId: string;
  slug: string;
  image: string;
  password: string;
  network: string;
  publicHost: string;
  portRange: { start: number; end: number };
};

export type ProvisionResult = {
  containerName: string;
  endpointHost: string;
  endpointPort: number;
  internalHost: string;
  internalPort: number;
};

export type RotateCredentialsInput = {
  databaseId: string;
  containerName: string;
};

export type RotateCredentialsResult = {
  password: string;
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
  getStatus(databaseId: string): Promise<RuntimeStatus>;
  snapshot(databaseId: string): Promise<SnapshotResult>;
}
