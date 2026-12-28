import type { PlanPolicy } from '@jostrix/config';
interface PlacedDatabase {
    name: string;
    storageUsageMb: number;
}
/**
 * Explains why these databases do not fit a plan, or returns null when they do. Memory shrinks to the
 * new plan's size, and a database that already holds more than that would refuse every write.
 */
export declare function explainPlanMisfit(plan: PlanPolicy, databases: PlacedDatabase[]): string | null;
export {};
//# sourceMappingURL=plan-fit.d.ts.map