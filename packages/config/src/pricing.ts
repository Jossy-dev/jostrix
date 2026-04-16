export type PlanKey = 'free' | 'usage' | 'fixed' | 'enterprise';

export type PlanPolicy = {
  key: PlanKey;
  name: string;
  tagline: string;
  monthlyPriceUsd: number;
  storageMb: number;
  monthlyCommands: number;
  monthlyBandwidthMb: number;
  maxDatabases: number;
  restRps: number;
  support: string;
  overagePer100kCommandsUsd?: number;
  storageOveragePerGbUsd?: number;
  highlight?: boolean;
  enterpriseContact?: boolean;
};

export const planCatalog: Record<PlanKey, PlanPolicy> = {
  free: {
    key: 'free',
    name: 'Free',
    tagline: 'Ship prototypes and personal tools with secure defaults.',
    monthlyPriceUsd: 0,
    storageMb: 256,
    monthlyCommands: 500_000,
    monthlyBandwidthMb: 1_024,
    maxDatabases: 2,
    restRps: 20,
    support: 'Community support',
  },
  usage: {
    key: 'usage',
    name: 'Usage-Based',
    tagline: 'Pay for what you use with clear command and storage pricing.',
    monthlyPriceUsd: 0,
    storageMb: 4_096,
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
    tagline: 'Predictable monthly pricing for production applications.',
    monthlyPriceUsd: 149,
    storageMb: 16_384,
    monthlyCommands: 150_000_000,
    monthlyBandwidthMb: 153_600,
    maxDatabases: 75,
    restRps: 1_000,
    support: 'Priority support',
  },
  enterprise: {
    key: 'enterprise',
    name: 'Enterprise',
    tagline: 'Private networking, advanced controls, and custom architecture.',
    monthlyPriceUsd: 0,
    storageMb: 131_072,
    monthlyCommands: 1_000_000_000,
    monthlyBandwidthMb: 1_048_576,
    maxDatabases: 500,
    restRps: 5_000,
    support: 'Dedicated success and support',
    enterpriseContact: true,
  },
};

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
