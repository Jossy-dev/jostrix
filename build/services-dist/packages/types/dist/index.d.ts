import { z } from 'zod';
export declare const projectSchema: z.ZodObject<{
    id: z.ZodString;
    slug: z.ZodString;
    name: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    createdAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    slug: string;
    name: string;
    createdAt: string;
    description?: string | null | undefined;
}, {
    id: string;
    slug: string;
    name: string;
    createdAt: string;
    description?: string | null | undefined;
}>;
export declare const databaseStatusSchema: z.ZodEnum<["PROVISIONING", "READY", "FAILED", "DELETING", "PAUSED"]>;
export declare const databaseEngineSchema: z.ZodEnum<["REDIS", "VALKEY"]>;
export declare const databaseSchema: z.ZodObject<{
    id: z.ZodString;
    projectId: z.ZodString;
    regionCode: z.ZodString;
    name: z.ZodString;
    slug: z.ZodString;
    status: z.ZodEnum<["PROVISIONING", "READY", "FAILED", "DELETING", "PAUSED"]>;
    engine: z.ZodEnum<["REDIS", "VALKEY"]>;
    endpointHost: z.ZodNullable<z.ZodString>;
    endpointPort: z.ZodNullable<z.ZodNumber>;
    tlsEndpointHost: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    tlsEndpointPort: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    restBaseUrl: z.ZodString;
    connectionStringPreview: z.ZodString;
    createdAt: z.ZodString;
    commandCountMonth: z.ZodNumber;
    storageUsageMb: z.ZodNumber;
    bandwidthUsageMb: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    id: string;
    slug: string;
    name: string;
    createdAt: string;
    status: "PROVISIONING" | "READY" | "FAILED" | "DELETING" | "PAUSED";
    projectId: string;
    regionCode: string;
    engine: "REDIS" | "VALKEY";
    endpointHost: string | null;
    endpointPort: number | null;
    restBaseUrl: string;
    connectionStringPreview: string;
    commandCountMonth: number;
    storageUsageMb: number;
    bandwidthUsageMb: number;
    tlsEndpointHost?: string | null | undefined;
    tlsEndpointPort?: number | null | undefined;
}, {
    id: string;
    slug: string;
    name: string;
    createdAt: string;
    status: "PROVISIONING" | "READY" | "FAILED" | "DELETING" | "PAUSED";
    projectId: string;
    regionCode: string;
    engine: "REDIS" | "VALKEY";
    endpointHost: string | null;
    endpointPort: number | null;
    restBaseUrl: string;
    connectionStringPreview: string;
    commandCountMonth: number;
    storageUsageMb: number;
    bandwidthUsageMb: number;
    tlsEndpointHost?: string | null | undefined;
    tlsEndpointPort?: number | null | undefined;
}>;
export declare const authUserSchema: z.ZodObject<{
    id: z.ZodString;
    email: z.ZodString;
    name: z.ZodString;
    emailVerified: z.ZodBoolean;
    organizationId: z.ZodString;
    organizationName: z.ZodString;
    role: z.ZodEnum<["owner", "admin", "developer", "billing_viewer"]>;
}, "strip", z.ZodTypeAny, {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    organizationId: string;
    organizationName: string;
    role: "owner" | "admin" | "developer" | "billing_viewer";
}, {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    organizationId: string;
    organizationName: string;
    role: "owner" | "admin" | "developer" | "billing_viewer";
}>;
export declare const usageSummarySchema: z.ZodObject<{
    commands: z.ZodNumber;
    bandwidthMb: z.ZodNumber;
    storageMb: z.ZodNumber;
    p95Ms: z.ZodNumber;
    p99Ms: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    p95Ms: number;
    p99Ms: number;
}, {
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    p95Ms: number;
    p99Ms: number;
}>;
export declare const usagePointSchema: z.ZodObject<{
    bucketStart: z.ZodString;
    commands: z.ZodNumber;
    bandwidthMb: z.ZodNumber;
    storageMb: z.ZodNumber;
    avgLatencyMs: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    bucketStart: string;
    avgLatencyMs: number;
}, {
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    bucketStart: string;
    avgLatencyMs: number;
}>;
export declare const apiKeySchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    prefix: z.ZodString;
    scopes: z.ZodArray<z.ZodString, "many">;
    createdAt: z.ZodString;
    lastUsedAt: z.ZodNullable<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    id: string;
    name: string;
    createdAt: string;
    prefix: string;
    scopes: string[];
    lastUsedAt: string | null;
}, {
    id: string;
    name: string;
    createdAt: string;
    prefix: string;
    scopes: string[];
    lastUsedAt: string | null;
}>;
export declare const pricingPlanSchema: z.ZodObject<{
    key: z.ZodString;
    name: z.ZodString;
    tagline: z.ZodString;
    monthlyPriceUsd: z.ZodNumber;
    storageMb: z.ZodNumber;
    monthlyCommands: z.ZodNumber;
    monthlyBandwidthMb: z.ZodNumber;
    maxDatabases: z.ZodNumber;
    restRps: z.ZodNumber;
    support: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    storageMb: number;
    key: string;
    tagline: string;
    monthlyPriceUsd: number;
    monthlyCommands: number;
    monthlyBandwidthMb: number;
    maxDatabases: number;
    restRps: number;
    support: string;
}, {
    name: string;
    storageMb: number;
    key: string;
    tagline: string;
    monthlyPriceUsd: number;
    monthlyCommands: number;
    monthlyBandwidthMb: number;
    maxDatabases: number;
    restRps: number;
    support: string;
}>;
export type ProjectDto = z.infer<typeof projectSchema>;
export type DatabaseDto = z.infer<typeof databaseSchema>;
export type AuthUserDto = z.infer<typeof authUserSchema>;
export type UsageSummaryDto = z.infer<typeof usageSummarySchema>;
export type UsagePointDto = z.infer<typeof usagePointSchema>;
export type ApiKeyDto = z.infer<typeof apiKeySchema>;
export type PricingPlanDto = z.infer<typeof pricingPlanSchema>;
//# sourceMappingURL=index.d.ts.map