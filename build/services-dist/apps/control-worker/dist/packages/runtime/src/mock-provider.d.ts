import type { ExecuteRedisCommandInput, ExecuteRedisCommandResult, HealthCheckResult, ProvisionDatabaseInput, ProvisionResult, ProvisioningProvider, RuntimeStats, RuntimeStatus } from './types.js';
/** In-memory stand-in for Docker. Supports enough to exercise the UI and metering locally. */
export declare class MockProvisioningProvider implements ProvisioningProvider {
    private readonly runId;
    private readonly databases;
    createDatabase({ databaseId }: ProvisionDatabaseInput): Promise<ProvisionResult>;
    deleteDatabase(databaseId: string): Promise<void>;
    rotatePassword(): Promise<void>;
    setAccess(): Promise<void>;
    resizeDatabase(): Promise<void>;
    executeCommand(input: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult>;
    checkHealth(): Promise<HealthCheckResult>;
    getStatus(): Promise<RuntimeStatus>;
    getStats(databaseId: string): Promise<RuntimeStats>;
    private database;
    private reply;
}
//# sourceMappingURL=mock-provider.d.ts.map