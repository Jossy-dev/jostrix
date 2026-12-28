import { type PlanPolicy } from '@jostrix/config';
export declare const usageRanges: {
    readonly '24h': {
        readonly unit: "hour";
        readonly buckets: 24;
    };
    readonly '7d': {
        readonly unit: "hour";
        readonly buckets: number;
    };
    readonly '30d': {
        readonly unit: "day";
        readonly buckets: 30;
    };
    readonly '90d': {
        readonly unit: "day";
        readonly buckets: 90;
    };
};
export type UsageRange = keyof typeof usageRanges;
export interface UsageWindow {
    unit: 'hour' | 'day';
    from: Date;
    buckets: Date[];
    /** The same stretch of time directly before this window. Null when it is no longer stored. */
    previous: {
        from: Date;
        to: Date;
    } | null;
}
/** Buckets are aligned to UTC, and the last one is still filling up. */
export declare function resolveUsageWindow(range: UsageRange, now: Date): UsageWindow;
export interface UsageRow {
    databaseId: string;
    bucket: Date;
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    /** Time the engine spent running commands. */
    busyMs: number;
}
export interface UsageDatabase {
    id: string;
    createdAt: Date;
    deletedAt: Date | null;
    storageUsageMb: number;
}
export declare function groupRowsByDatabase(rows: UsageRow[]): Map<string, UsageRow[]>;
/** Adds up the rows of all databases per bucket, including buckets in which nothing happened. */
export declare function buildUsagePoints(window: UsageWindow, databases: UsageDatabase[], rowsByDatabase: Map<string, UsageRow[]>): {
    bucketStart: string;
    avgLatencyMs: number | null;
    commands: number;
    bandwidthMb: number;
    storageMb: number;
}[];
export declare function sumUsageRows(rows: UsageRow[]): {
    commands: number;
    bandwidthMb: number;
    avgLatencyMs: number | null;
};
/** Continues this month's average pace to the end of the month. */
export declare function projectPeriodTotal(used: number, activeSince: Date, now: Date, periodEnd: Date): number | null;
interface AllowanceDatabase extends UsageDatabase {
    usagePeriodStart: Date;
    commandCountMonth: number;
    bandwidthUsageMb: number;
}
/** What the workspace has used of its plan this month. Deleted databases keep counting. */
export declare function buildAllowance(plan: PlanPolicy, databases: AllowanceDatabase[], now: Date): {
    period: {
        start: string;
        end: string;
    };
    plan: {
        key: import("@jostrix/config").PlanKey;
        name: string;
        overagePer100kCommandsUsd: number | null;
    };
    overQuota: boolean;
    allowance: {
        commands: {
            used: number;
            limit: number;
            projected: number | null;
        };
        bandwidthMb: {
            used: number;
            limit: number;
            projected: number | null;
        };
        storageMb: {
            used: number;
            limit: number;
        };
        databases: {
            used: number;
            limit: number;
        };
    };
};
export {};
//# sourceMappingURL=report.d.ts.map