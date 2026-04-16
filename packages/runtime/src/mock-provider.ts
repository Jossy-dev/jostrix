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

export class MockProvisioningProvider implements ProvisioningProvider {
  async createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult> {
    return {
      containerName: `mock-${input.databaseId}`,
      endpointHost: input.publicHost,
      endpointPort: input.portRange.start,
      internalHost: `${input.slug}.mock`,
      internalPort: 6379,
    };
  }

  async deleteDatabase(): Promise<void> {}

  async rotateCredentials(_input: RotateCredentialsInput): Promise<RotateCredentialsResult> {
    return { password: createSecret('jxpwd', 18) };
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
