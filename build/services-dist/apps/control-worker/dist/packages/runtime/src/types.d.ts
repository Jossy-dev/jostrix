export type RuntimeStatus = 'ready' | 'missing' | 'stopped';
export interface ProvisionDatabaseInput {
    databaseId: string;
    password: string;
    /** Maximum dataset size for this database, in megabytes. */
    memoryMb: number;
}
export interface ProvisionResult {
    containerName: string;
    /** Loopback-only plaintext endpoint. Only set when TLS is disabled. */
    endpointHost: string | null;
    endpointPort: number | null;
    /** Public TLS endpoint. */
    tlsEndpointHost: string | null;
    tlsEndpointPort: number | null;
    internalHost: string;
    internalPort: number;
}
export interface ExecuteRedisCommandInput {
    databaseId: string;
    command: string;
    args: string[];
}
export interface ExecuteRedisCommandResult {
    result: unknown;
    durationMs: number;
}
export interface HealthCheckResult {
    status: RuntimeStatus;
    ok: boolean;
    response: string | null;
    durationMs: number | null;
    checkedAt: string;
}
/**
 * Counters read from a running database. Totals are cumulative since the engine
 * process identified by `runId` started, so consumers must diff consecutive samples.
 */
export interface RuntimeStats {
    runId: string;
    /** Customer commands, excluding connection setup and JoStrix housekeeping. */
    commands: number;
    /** Total execution time of those commands. */
    busyMicros: number;
    networkBytes: number;
    /** Bytes added to `networkBytes` by reading these statistics once. */
    samplingBytes: number;
    usedMemoryBytes: number;
    p95LatencyMs: number;
    p99LatencyMs: number;
}
export interface ProvisioningProvider {
    /** Idempotent: calling it again for an existing database returns its endpoints. */
    createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult>;
    /** Idempotent: deleting a missing database succeeds. */
    deleteDatabase(databaseId: string): Promise<void>;
    /** Replaces the password and disconnects sessions that used the old one. */
    rotatePassword(databaseId: string, password: string): Promise<void>;
    /** Allows or blocks customer connections without touching stored data. */
    setAccess(databaseId: string, enabled: boolean): Promise<void>;
    resizeDatabase(databaseId: string, memoryMb: number): Promise<void>;
    executeCommand(input: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult>;
    checkHealth(databaseId: string): Promise<HealthCheckResult>;
    getStatus(databaseId: string): Promise<RuntimeStatus>;
    getStats(databaseId: string): Promise<RuntimeStats>;
}
//# sourceMappingURL=types.d.ts.map