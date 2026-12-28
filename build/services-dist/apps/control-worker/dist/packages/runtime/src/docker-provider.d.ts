import type { ExecuteRedisCommandInput, ExecuteRedisCommandResult, HealthCheckResult, ProvisionDatabaseInput, ProvisionResult, ProvisioningProvider, RuntimeStats, RuntimeStatus } from './types.js';
export interface DockerProviderOptions {
    dockerBinary: string;
    image: string;
    network: string;
    /** Secret from which per-database agent passwords are derived. */
    adminSecret: string;
    publicHost: string;
    bindHost: string;
    portRange: {
        start: number;
        end: number;
    };
    /** Host directory containing tls.crt and tls.key. Enables public TLS when set. */
    tlsCertDir?: string | undefined;
    cgroupParent?: string | undefined;
    /**
     * How the agent reaches databases: over the Docker network when the agent runs in a
     * container, or through the published loopback port when it runs on the host.
     */
    connectVia: 'network' | 'published';
}
export declare class DockerProvisioningProvider implements ProvisioningProvider {
    private readonly options;
    private readonly pool;
    /** Creations run one at a time so that two databases never pick the same port. */
    private creationQueue;
    constructor(options: DockerProviderOptions);
    createDatabase(input: ProvisionDatabaseInput): Promise<ProvisionResult>;
    deleteDatabase(databaseId: string): Promise<void>;
    rotatePassword(databaseId: string, password: string): Promise<void>;
    setAccess(databaseId: string, enabled: boolean): Promise<void>;
    resizeDatabase(databaseId: string, memoryMb: number): Promise<void>;
    executeCommand(input: ExecuteRedisCommandInput): Promise<ExecuteRedisCommandResult>;
    checkHealth(databaseId: string): Promise<HealthCheckResult>;
    getStatus(databaseId: string): Promise<RuntimeStatus>;
    getStats(databaseId: string): Promise<RuntimeStats>;
    /** Makes every running database re-read the certificate files after a renewal. */
    reloadCertificates(): Promise<{
        reloaded: number;
        failed: number;
    }>;
    checkReadiness(): Promise<void>;
    close(): void;
    private createContainer;
    private runArgs;
    private memoryArgs;
    private updateCustomerAccess;
    private waitUntilReady;
    private resolveAddress;
    private publishedPort;
    private inspect;
    private listContainers;
    private removeContainer;
    private docker;
    private agentPassword;
    private containerName;
    private volumeName;
}
//# sourceMappingURL=docker-provider.d.ts.map