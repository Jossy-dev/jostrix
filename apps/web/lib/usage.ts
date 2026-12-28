import { formatCompactNumber, formatCurrency, formatMegabytes, formatShortDate } from './utils';

export const usageRanges = [
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
] as const;

export type UsageRange = (typeof usageRanges)[number]['value'];

export type UsageScope = { projectId?: string } | { databaseId?: string };

export interface UsagePoint {
  bucketStart: string;
  commands: number;
  bandwidthMb: number;
  storageMb: number;
  /** Null while no commands ran. */
  avgLatencyMs: number | null;
}

export interface UsageDatabaseSummary {
  id: string;
  name: string;
  project: { id: string; name: string };
  status: string;
  suspensionReason: 'QUOTA' | 'ADMIN' | null;
  deletedAt: string | null;
  commands: number;
  bandwidthMb: number;
  avgLatencyMs: number | null;
  storageMb: number;
  memoryMb: number;
  p95LatencyMs: number | null;
}

export interface Allowance {
  used: number;
  limit: number;
  /** Expected total at the end of the month. Null when it is too early to tell. */
  projected?: number | null;
}

export interface UsageReport {
  period: { start: string; end: string };
  plan: { key: string; name: string; overagePer100kCommandsUsd: number | null };
  overQuota: boolean;
  allowance: Record<'commands' | 'bandwidthMb' | 'storageMb' | 'databases', Allowance>;
  range: UsageRange;
  bucketSize: 'hour' | 'day';
  lastMeteredAt: string | null;
  totals: {
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    avgLatencyMs: number | null;
  };
  previousTotals: { commands: number; bandwidthMb: number } | null;
  points: UsagePoint[];
  databases: UsageDatabaseSummary[];
}

export const nearLimitRatio = 0.8;

export function usageRatio({ used, limit }: Pick<Allowance, 'used' | 'limit'>) {
  return limit > 0 ? used / limit : 0;
}

export function formatPercent(ratio: number) {
  if (ratio > 0 && ratio < 0.01) {
    return '<1%';
  }
  // Rounding down keeps 99.6% from reading as a limit that was already reached.
  return `${Math.floor(ratio * 100)}%`;
}

/** Describes the change since the previous period, or null when there is nothing to compare. */
export function describeChange(current: number, previous: number | undefined) {
  if (!previous) {
    return null;
  }
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) {
    return 'No change';
  }
  // Large factors are easier to read than percentages in the thousands.
  return percent >= 1000
    ? `${formatCompactNumber(current / previous)}× more`
    : `${Math.abs(percent)}% ${percent > 0 ? 'more' : 'less'}`;
}

/**
 * Evenly spaced round values from zero to just above the maximum. `unit` is the size of the
 * displayed unit, so that 2 GB lands on a tick although the data is measured in MB.
 */
export function axisTicks(max: number, { unit = 1, wholeNumbers = false } = {}) {
  const roughStep = max / unit / 4;
  if (!(roughStep > 0)) {
    return [0, 1];
  }
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const factor = [1, 2, 2.5, 5, 10].find((item) => item * magnitude >= roughStep) ?? 10;
  const step = wholeNumbers ? Math.ceil(factor * magnitude) : factor * magnitude;
  const count = Math.ceil(max / unit / step);
  return Array.from({ length: count + 1 }, (_, index) => Number((index * step).toPrecision(6)) * unit);
}

export interface UsageAlert {
  tone: 'danger' | 'warning' | 'info';
  title: string;
  description: string;
}

/** The most important thing to know about this month's allowance, if anything. */
export function getUsageAlert({ plan, period, overQuota, allowance }: UsageReport): UsageAlert | null {
  const resetDate = formatShortDate(period.end);
  const { commands, bandwidthMb } = allowance;

  if (overQuota) {
    return {
      tone: 'danger',
      title: 'Your monthly allowance is used up',
      description: `Databases in this workspace are paused until ${resetDate}. Move to a larger plan to bring them back sooner. Your data is kept.`,
    };
  }

  // Plans with overage pricing are billed for extra commands and never paused for them.
  const enforced = [
    ...(plan.overagePer100kCommandsUsd
      ? []
      : [{ name: 'commands', format: formatCompactNumber, ...commands }]),
    { name: 'bandwidth', format: formatMegabytes, ...bandwidthMb },
  ].sort((left, right) => usageRatio(right) - usageRatio(left));

  const nearLimit = enforced.find((item) => usageRatio(item) >= nearLimitRatio);
  if (nearLimit) {
    return {
      tone: 'warning',
      title: `You have used ${formatPercent(usageRatio(nearLimit))} of this month's ${nearLimit.name}`,
      description: `At 100%, databases in this workspace are paused until ${resetDate}.`,
    };
  }

  const overPace = enforced.find((item) => (item.projected ?? 0) > item.limit);
  if (overPace) {
    return {
      tone: 'warning',
      title: `You may run out of ${overPace.name} before ${resetDate}`,
      description: `At this month's pace you would use ${overPace.format(overPace.projected ?? 0)} of ${overPace.format(overPace.limit)}. Databases are paused when the limit is reached.`,
    };
  }

  if (plan.overagePer100kCommandsUsd && commands.used > commands.limit) {
    return {
      tone: 'info',
      title: 'You are past the included commands',
      description: `Your databases keep running. Extra commands cost ${formatCurrency(plan.overagePer100kCommandsUsd)} per 100K.`,
    };
  }

  return null;
}
