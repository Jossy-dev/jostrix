import type { PlanPolicy } from '@jostrix/config';
import { formatCompactNumber, formatExactCurrency, formatMegabytes } from '@/lib/utils';

export function planPrice(plan: PlanPolicy) {
  if (plan.enterpriseContact) {
    return 'Contact us';
  }
  if (plan.overagePer100kCommandsUsd) {
    return `$${plan.monthlyPriceUsd} a month, then pay per use`;
  }
  return `$${plan.monthlyPriceUsd} a month`;
}

/** What a plan includes, and what happens past it. Used wherever someone picks a plan. */
export function planFacts(plan: PlanPolicy) {
  if (plan.enterpriseContact) {
    return ['Limits agreed with you', plan.support];
  }
  return [
    `${formatCompactNumber(plan.monthlyCommands)} commands a month`,
    ...(plan.overagePer100kCommandsUsd
      ? [`${formatExactCurrency(plan.overagePer100kCommandsUsd)} per 100K commands after that`]
      : []),
    `${formatMegabytes(plan.monthlyBandwidthMb)} bandwidth a month`,
    `${plan.maxDatabases} databases, up to ${formatMegabytes(plan.databaseMemoryMb)} each`,
    `${formatMegabytes(plan.storageMb)} storage in total`,
    ...(plan.storageOveragePerGbUsd
      ? [`${formatExactCurrency(plan.storageOveragePerGbUsd)} per extra GB of storage`]
      : []),
    plan.support,
  ];
}

export function PlanFacts({ plan }: { plan: PlanPolicy }) {
  return (
    <ul className="space-y-2 text-sm text-copy">
      {planFacts(plan).map((fact) => (
        <li key={fact}>{fact}</li>
      ))}
    </ul>
  );
}
