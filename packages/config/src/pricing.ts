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

export const planCatalog: Record<PlanKey, PlanPolicy> = {
  free: {
    key: 'free',
    name: 'Free',
    tagline: 'For trying things out and personal projects.',
    monthlyPriceUsd: 0,
    storageMb: 128,
    databaseMemoryMb: 64,
    monthlyCommands: 500_000,
    monthlyBandwidthMb: 1_024,
    maxDatabases: 2,
    restRps: 20,
    support: 'Community support',
  },
  usage: {
    key: 'usage',
    name: 'Usage-Based',
    tagline: 'For apps with traffic that changes.',
    monthlyPriceUsd: 0,
    storageMb: 4_096,
    databaseMemoryMb: 256,
    monthlyCommands: 25_000_000,
    monthlyBandwidthMb: 51_200,
    maxDatabases: 25,
    restRps: 300,
    support: 'Email support',
    overagePer100kCommandsUsd: 0.12,
    storageOveragePerGbUsd: 1.9,
    highlight: true,
  },
  fixed: {
    key: 'fixed',
    name: 'Fixed',
    tagline: 'For production apps that need a fixed bill.',
    monthlyPriceUsd: 149,
    storageMb: 16_384,
    databaseMemoryMb: 1_024,
    monthlyCommands: 150_000_000,
    monthlyBandwidthMb: 153_600,
    maxDatabases: 75,
    restRps: 1_000,
    support: 'Priority support',
  },
  enterprise: {
    key: 'enterprise',
    name: 'Enterprise',
    tagline: 'For needs beyond the Fixed plan.',
    monthlyPriceUsd: 0,
    storageMb: 131_072,
    databaseMemoryMb: 4_096,
    monthlyCommands: 1_000_000_000,
    monthlyBandwidthMb: 1_048_576,
    maxDatabases: 500,
    restRps: 5_000,
    support: 'Dedicated success and support',
    enterpriseContact: true,
  },
};

export function resolvePlan(planKey: string | null | undefined): PlanPolicy {
  return planCatalog[planKey as PlanKey] ?? planCatalog.free;
}

/**
 * Memory a database gets on a server with this capacity. One database may take at most half of it, so
 * a plan made for larger servers still works on a small one instead of being refused as full.
 */
export function databaseMemoryFor(plan: PlanPolicy, hostCapacityMb: number) {
  return Math.min(plan.databaseMemoryMb, Math.floor(hostCapacityMb / 2));
}

/** Plans with overage pricing are billed for extra commands instead of being cut off. */
export function isOverQuota(plan: PlanPolicy, usage: { commands: number; bandwidthMb: number }) {
  const commandsExhausted = !plan.overagePer100kCommandsUsd && usage.commands >= plan.monthlyCommands;
  return commandsExhausted || usage.bandwidthMb >= plan.monthlyBandwidthMb;
}

/** Usage is counted per calendar month in UTC. */
export function usagePeriodStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export function estimateUsageInvoice(planKey: PlanKey, commandCount: number, storageMb: number) {
  const plan = planCatalog[planKey];
  if (!plan) {
    throw new Error(`Unknown plan: ${planKey}`);
  }

  let subtotal = plan.monthlyPriceUsd;
  const lineItems = [
    {
      description: `${plan.name} base plan`,
      amountUsd: plan.monthlyPriceUsd,
    },
  ];

  if (plan.overagePer100kCommandsUsd && commandCount > plan.monthlyCommands) {
    const overageUnits = Math.ceil((commandCount - plan.monthlyCommands) / 100_000);
    const amountUsd = Number((overageUnits * plan.overagePer100kCommandsUsd).toFixed(2));
    subtotal += amountUsd;
    lineItems.push({
      description: `Command overage (${overageUnits} x 100k commands)`,
      amountUsd,
    });
  }

  if (plan.storageOveragePerGbUsd && storageMb > plan.storageMb) {
    const overageGb = Math.ceil((storageMb - plan.storageMb) / 1024);
    const amountUsd = Number((overageGb * plan.storageOveragePerGbUsd).toFixed(2));
    subtotal += amountUsd;
    lineItems.push({
      description: `Storage overage (${overageGb} GB)`,
      amountUsd,
    });
  }

  return {
    subtotalUsd: Number(subtotal.toFixed(2)),
    lineItems,
  };
}
