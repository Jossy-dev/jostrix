import type { PlanPolicy } from '@jostrix/config';

interface PlacedDatabase {
  name: string;
  storageUsageMb: number;
}

/**
 * Explains why these databases do not fit a plan, or returns null when they do. Memory shrinks to the
 * new plan's size, and a database that already holds more than that would refuse every write.
 */
export function explainPlanMisfit(plan: PlanPolicy, databases: PlacedDatabase[]) {
  if (databases.length > plan.maxDatabases) {
    return `The ${plan.name} plan includes ${plan.maxDatabases} databases and you have ${databases.length}. Delete ${databases.length - plan.maxDatabases} first.`;
  }

  const tooLarge = databases.find((database) => database.storageUsageMb >= plan.databaseMemoryMb);
  if (tooLarge) {
    return `"${tooLarge.name}" holds more than the ${plan.databaseMemoryMb} MB per database that the ${plan.name} plan allows. Remove some data first.`;
  }

  return null;
}
