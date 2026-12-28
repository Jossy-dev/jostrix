import type { APIKey, Database, DatabaseRegion, Membership, Organization, Project, UsageRollup, User } from '@jostrix/db';
type MembershipWithOrganization = Membership & {
    organization: Organization;
};
export declare function serializeAuthUser(user: User, membership: MembershipWithOrganization, options?: {
    isAdmin?: boolean;
}): {
    id: string;
    email: string;
    name: string;
    emailVerified: boolean;
    organizationId: string;
    organizationName: string;
    role: string;
    isAdmin: boolean;
};
export declare function serializeProject(project: Project & {
    _count?: {
        databases: number;
    };
}): {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    createdAt: string;
    databaseCount: number;
};
export declare function serializeDatabase(database: Database & {
    region: DatabaseRegion;
    project?: Project;
}): {
    id: string;
    projectId: string;
    regionCode: string;
    regionName: string;
    name: string;
    slug: string;
    status: import("@jostrix/db").$Enums.DatabaseStatus;
    suspensionReason: import("@jostrix/db").$Enums.SuspensionReason | null;
    memoryMb: number;
    engine: import("@jostrix/db").$Enums.DatabaseEngine;
    endpointHost: string | null;
    endpointPort: number | null;
    tlsEndpointHost: string | null;
    tlsEndpointPort: number | null;
    restBaseUrl: string;
    connectionStringPreview: string;
    createdAt: string;
    commandCountMonth: number;
    storageUsageMb: number;
    bandwidthUsageMb: number;
    p95LatencyMs: number;
    p99LatencyMs: number;
    project: {
        id: string;
        name: string;
        slug: string;
    } | undefined;
};
export declare function serializeApiKey(apiKey: APIKey): {
    id: string;
    name: string;
    prefix: string;
    scopes: string[];
    createdAt: string;
    lastUsedAt: string | null;
};
export declare function serializeUsageRollups(points: UsageRollup[]): {
    bucketStart: string;
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
    p99LatencyMs: number;
}[];
export {};
//# sourceMappingURL=serializers.d.ts.map