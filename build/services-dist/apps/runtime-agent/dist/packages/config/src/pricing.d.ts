export type PlanKey = 'free' | 'usage' | 'fixed' | 'enterprise';
export interface PlanPolicy {
    key: PlanKey;
    name: string;
    tagline: string;
    monthlyPriceUsd: number;
    /** Total storage included across the workspace. */
    storageMb: number;
    /** Memory limit of each database, on a server that is large enough. See `databaseMemoryFor`. */
    databaseMemoryMb: number;
    monthlyCommands: number;
    monthlyBandwidthMb: number;
    maxDatabases: number;
    restRps: number;
    support: string;
    overagePer100kCommandsUsd?: number;
    storageOveragePerGbUsd?: number;
    highlight?: boolean;
    enterpriseContact?: boolean;
}
export declare const planCatalog: Record<PlanKey, PlanPolicy>;
export declare function resolvePlan(planKey: string | null | undefined): PlanPolicy;
/**
 * Memory a database gets on a server with this capacity. One database may take at most half of it, so
 * a plan made for larger servers still works on a small one instead of being refused as full.
 */
export declare function databaseMemoryFor(plan: PlanPolicy, hostCapacityMb: number): number;
/** Plans with overage pricing are billed for extra commands instead of being cut off. */
export declare function isOverQuota(plan: PlanPolicy, usage: {
    commands: number;
    bandwidthMb: number;
}): boolean;
/** Usage is counted per calendar month in UTC. */
export declare function usagePeriodStart(now?: Date): Date;
export declare function estimateUsageInvoice(planKey: PlanKey, commandCount: number, storageMb: number): {
    subtotalUsd: number;
    lineItems: {
        description: string;
        amountUsd: number;
    }[];
};
//# sourceMappingURL=pricing.d.ts.map