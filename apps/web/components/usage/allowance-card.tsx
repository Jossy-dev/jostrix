import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, buttonClasses } from '@jostrix/ui';
import { formatPercent, usageRatio, type Allowance, type UsageReport } from '@/lib/usage';
import { formatCompactNumber, formatMegabytes, formatNumber, formatShortDate } from '@/lib/utils';
import { UsageBar } from './usage-bar';

const meters: {
  key: keyof UsageReport['allowance'];
  label: string;
  format: (value: number) => string;
  /** False where using everything is normal and has no consequences. */
  tracksLimit?: boolean;
}[] = [
  { key: 'commands', label: 'Commands', format: formatCompactNumber },
  { key: 'bandwidthMb', label: 'Bandwidth', format: formatMegabytes },
  { key: 'storageMb', label: 'Storage', format: formatMegabytes },
  { key: 'databases', label: 'Databases', format: formatNumber, tracksLimit: false },
];

export function AllowanceCard({ report }: { report: UsageReport }) {
  const { plan, period, overQuota, allowance } = report;
  const resetDate = formatShortDate(period.end);

  return (
    <Card className="border-line bg-surface">
      <CardHeader className="flex flex-col gap-4 space-y-0 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>This month on the {plan.name} plan</CardTitle>
          <CardDescription>
            Commands and bandwidth start over on {resetDate}.
          </CardDescription>
        </div>
        <Link href="/app/billing" className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'shrink-0' })}>
          Manage plan
        </Link>
      </CardHeader>
      <CardContent className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
        {meters.map(({ key, label, format, tracksLimit = true }) => (
          <AllowanceMeter
            key={key}
            label={label}
            allowance={allowance[key]}
            showProjection={!overQuota}
            format={format}
            resetDate={resetDate}
            tracksLimit={tracksLimit}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function AllowanceMeter({
  label,
  allowance,
  showProjection,
  format,
  resetDate,
  tracksLimit,
}: {
  label: string;
  allowance: Allowance;
  /** Suspended databases have no pace to continue. */
  showProjection: boolean;
  format: (value: number) => string;
  resetDate: string;
  tracksLimit: boolean;
}) {
  const ratio = usageRatio(allowance);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-copy">{label}</span>
        <span className="text-muted">{formatPercent(ratio)}</span>
      </div>
      <UsageBar label={`${label} used`} ratio={ratio} tracksLimit={tracksLimit} className="mt-3" />
      <div className="mt-3 text-sm text-muted">
        <span className="font-medium text-ink">{format(allowance.used)}</span> of{' '}
        {format(allowance.limit)}
      </div>
      {showProjection && allowance.projected ? (
        <div className="mt-1 text-xs text-muted">
          On pace for {format(allowance.projected)} by {resetDate}
        </div>
      ) : null}
    </div>
  );
}
