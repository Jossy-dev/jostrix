import { cn } from '@jostrix/ui';
import { formatPercent, nearLimitRatio } from '@/lib/usage';

export function UsageBar({
  label,
  ratio,
  className,
  tracksLimit = true,
}: {
  label: string;
  ratio: number;
  className?: string;
  /** Turns the bar amber and red near its end. Off for bars that only show a share. */
  tracksLimit?: boolean;
}) {
  const tone =
    tracksLimit && ratio >= 1
      ? { track: 'bg-dangerSoft', fill: 'bg-danger' }
      : tracksLimit && ratio >= nearLimitRatio
        ? { track: 'bg-warningSoft', fill: 'bg-warning' }
        : { track: 'bg-track', fill: 'bg-chart' };

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.floor(ratio * 100))}
      aria-valuetext={formatPercent(ratio)}
      className={cn('h-2 overflow-hidden rounded-full', tone.track, className)}
    >
      <div
        className={cn('h-full rounded-full', tone.fill)}
        style={{ width: `${Math.min(1, ratio) * 100}%`, minWidth: ratio > 0 ? 4 : 0 }}
      />
    </div>
  );
}
