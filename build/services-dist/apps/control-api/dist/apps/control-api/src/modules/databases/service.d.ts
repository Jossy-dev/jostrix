import { buildDatabaseConnectionBundle } from '../../lib/database-connections.js';
export interface DatabaseSecrets {
    redisPassword: string;
    restToken: string;
}
/** An expected failure that the route turns into a response with this status. */
export declare class DatabaseServiceError extends Error {
    readonly statusCode: number;
    readonly expose = true;
    constructor(statusCode: number, message: string);
}
export declare function generateSecrets(): DatabaseSecrets;
export declare function buildCredentialRows(databaseId: string, { redisPassword, restToken }: DatabaseSecrets): ({
    databaseId: string;
    type: "REDIS_PASSWORD";
    label: string;
    secretCiphertext: string;
    lastFour: string;
    lastRevealedAt: Date;
    tokenPrefix?: never;
    tokenHash?: never;
} | {
    databaseId: string;
    type: "REST_TOKEN";
    label: string;
    tokenPrefix: string;
    tokenHash: string;
    lastFour: string;
    lastRevealedAt: Date;
    secretCiphertext?: never;
})[];
/** The one-time response that shows new secrets to their owner. */
export declare function buildCredentialsResponse(database: Parameters<typeof buildDatabaseConnectionBundle>[0], secrets: DatabaseSecrets): {
    connectionString: string;
    redissConnectionString: string | null;
    redisConnectionString: string | null;
    restUrl: string;
    redisPassword: string;
    restToken: string;
};
export declare function createDatabase(input: {
    organizationId: string;
    projectId: string;
    name: string;
    regionCode: string;
    engine: 'REDIS' | 'VALKEY';
}): Promise<{
    database: {
        project: {
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            organizationId: string;
            slug: string;
            description: string | null;
        };
        region: {
            code: string;
            name: string;
            id: string;
            createdAt: Date;
            provider: string;
            city: string;
            country: string;
        };
    } & {
        status: import("@jostrix/db").$Enums.DatabaseStatus;
        name: string;
        memoryMb: number;
        internalPort: number | null;
        endpointHost: string | null;
        endpointPort: number | null;
        tlsEndpointHost: string | null;
        tlsEndpointPort: number | null;
        internalHost: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        organizationId: string;
        slug: string;
        projectId: string;
        environmentId: string | null;
        regionId: string;
        hostId: string | null;
        planKey: string;
        engine: import("@jostrix/db").$Enums.DatabaseEngine;
        suspensionReason: import("@jostrix/db").$Enums.SuspensionReason | null;
        provider: import("@jostrix/db").$Enums.ProvisioningProvider;
        restPathToken: string;
        usagePeriodStart: Date;
        commandCountMonth: number;
        bandwidthUsageMb: number;
        storageUsageMb: number;
        p95LatencyMs: number;
        p99LatencyMs: number;
        lastProvisionedAt: Date | null;
        lastHealthCheckAt: Date | null;
        lastMeteredAt: Date | null;
        deletedAt: Date | null;
    };
    secrets: DatabaseSecrets;
}>;
export declare function requestDatabaseDeletion(database: {
    id: string;
    hostId: string | null;
}): Promise<void>;
/** Starts over with the same settings and passwords. Only a database that never ran can be retried. */
export declare function retryDatabase(database: {
    id: string;
    hostId: string | null;
}): Promise<void>;
//# sourceMappingURL=service.d.ts.map