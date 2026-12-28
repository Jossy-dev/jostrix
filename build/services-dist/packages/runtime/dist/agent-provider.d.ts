import type { ExecuteRedisCommandInput, ExecuteRedisCommandResult, HealthCheckResult, ProvisionDatabaseInput, ProvisionResult, ProvisioningProvider, RuntimeStats, RuntimeStatus } from './types.js';
/** Talks to the runtime agent, the only service that is allowed to control Docker. */
export declare class AgentProvisioningProvider implements ProvisioningProvider {
    private readonly baseUrl;
    private readonly token;
    constructor(baseUrl: string, token: string);
    createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult>;
    deleteDatabase(databaseId: string): Promise<void>;
    rotatePassword(databaseId: string, password: string): Promise<void>;
    setAccess(databaseId: string, enabled: boolean): Promise<void>;
    resizeDatabase(databaseId: string, memoryMb: number): Promise<void>;
    executeCommand({ databaseId, command, args }: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult>;
    checkHealth(databaseId: string): Promise<HealthCheckResult>;
    getStatus(databaseId: string): Promise<RuntimeStatus>;
    getStats(databaseId: string): Promise<RuntimeStats>;
    private databasePath;
    private request;
}
//# sourceMappingURL=agent-provider.d.ts.map