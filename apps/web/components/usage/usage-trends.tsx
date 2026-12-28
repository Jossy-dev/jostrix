'use client';

import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from 'recharts';
import { Card, cn } from '@jostrix/ui';
import { axisTicks, describeChange, type UsagePoint, type UsageReport } from '@/lib/usage';
import {
  formatCompactNumber,
  formatDateTime,
  formatLatency,
  formatMegabytes,
  formatNumber,
  formatShortDate,
  formatTimeLabel,
  megabyteUnit,
} from '@/lib/utils';

const seriesColor = 'var(--chart)';

type MetricKey = 'commands' | 'bandwidthMb' | 'storageMb' | 'avgLatencyMs';

const metrics: {
  key: MetricKey;
  label: string;
  chartTitle: string;
  format: (value: number) => string;
  formatExact?: (value: number) => string;
}[] = [
  {
    key: 'commands',
    label: 'Commands',
    chartTitle: 'Commands run',
    format: formatCompactNumber,
    formatExact: formatNumber,
  },
  { key: 'bandwidthMb', label: 'Bandwidth', chartTitle: 'Data transferred', format: formatMegabytes },
  { key: 'storageMb', label: 'Storage', chartTitle: 'Data stored', format: formatMegabytes },
  {
    key: 'avgLatencyMs',
    label: 'Average latency',
    chartTitle: 'Average time per command, without network time',
    format: formatLatency,
  },
];

function formatValue(metric: (typeof metrics)[number], value: number | null) {
  return value === null ? '–' : (metric.formatExact ?? metric.format)(value);
}

export function UsageTrends({ report }: { report: UsageReport }) {
  const [metricKey, setMetricKey] = useState<MetricKey>('commands');
  const metric = metrics.find((item) => item.key === metricKey) ?? metrics[0]!;
  const { points, totals, previousTotals, bucketSize, range } = report;
  const isSize = metric.key === 'bandwidthMb' || metric.key === 'storageMb';
  const max = Math.max(...points.map((point) => point[metric.key] ?? 0));
  const yTicks = axisTicks(max, {
    unit: isSize ? megabyteUnit(max) : 1,
    wholeNumbers: metric.key === 'commands',
  });
  const formatTick = (value: number) => (value === 0 ? '0' : metric.format(value));
  const lastBucket = points.at(-1)?.bucketStart;

  const formatBucket = (bucketStart: string) =>
    bucketSize === 'day' ? formatShortDate(bucketStart) : formatDateTime(bucketStart);
  const bucketNote = (bucketStart: string) => (bucketStart === lastBucket ? ' (so far)' : '');

  function describeTile(key: MetricKey) {
    if (key === 'storageMb') {
      return 'Stored right now';
    }
    if (key === 'avgLatencyMs') {
      return 'Per command, in the engine';
    }
    const change = describeChange(totals[key], previousTotals?.[key]);
    return change ? `${change} than the period before`.replace('No change than', 'No change from') : 'In this period';
  }

  return (
    <Card className="overflow-hidden border-line bg-surface">
      <div className="grid grid-cols-2 gap-px border-b border-line bg-selected xl:grid-cols-4">
        {metrics.map((item) => {
          const active = item.key === metric.key;
          const value = totals[item.key];

          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => setMetricKey(item.key)}
              className={cn(
                'relative p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus sm:p-5',
                active ? 'bg-selected' : 'bg-surface hover:bg-hover',
              )}
            >
              {active ? <span className="absolute inset-x-0 top-0 h-0.5 bg-chart" /> : null}
              <span className="block text-sm text-muted">{item.label}</span>
              <span className="mt-2 block text-2xl font-semibold text-ink">
                {value === null ? '–' : item.format(value)}
              </span>
              <span className="mt-1 block text-xs text-muted">{describeTile(item.key)}</span>
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-6">
        <div className="mb-4 text-sm text-muted">
          <span className="font-medium text-ink">{metric.chartTitle}</span> per {bucketSize}, in UTC
        </div>
        <div key={metric.key} className="chart relative h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={points}
              margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
              accessibilityLayer
            >
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis
                dataKey="bucketStart"
                {...(range === '7d'
                  ? {
                      ticks: points
                        .filter((point) => new Date(point.bucketStart).getUTCHours() === 0)
                        .map((point) => point.bucketStart),
                    }
                  : {})}
                tickFormatter={range === '24h' ? formatTimeLabel : formatShortDate}
                interval="preserveStartEnd"
                minTickGap={36}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                dy={8}
              />
              <YAxis
                domain={[0, yTicks.at(-1) ?? 1]}
                ticks={yTicks}
                tickFormatter={formatTick}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={64}
              />
              <Tooltip
                cursor={{ stroke: 'var(--control)' }}
                content={({ active, payload }: TooltipProps<number, string>) => {
                  const point = payload?.[0]?.payload as UsagePoint | undefined;
                  if (!active || !point) {
                    return null;
                  }
                  return (
                    <div className="rounded-xl border border-line bg-tooltip px-3 py-2 text-sm shadow-lg">
                      <div className="font-semibold text-ink">
                        {formatValue(metric, point[metric.key])}
                      </div>
                      <div className="mt-0.5 text-xs text-muted">
                        {formatBucket(point.bucketStart)}
                        {bucketNote(point.bucketStart)}
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="linear"
                dataKey={metric.key}
                name={metric.label}
                stroke={seriesColor}
                strokeWidth={2}
                strokeLinejoin="round"
                fill={seriesColor}
                fillOpacity={0.12}
                // A lone hour between quiet ones has no line to draw, so latency gets dots.
                dot={metric.key === 'avgLatencyMs' ? { r: 1.5, fill: seriesColor, strokeWidth: 0 } : false}
                activeDot={{ r: 4, fill: seriesColor, stroke: 'var(--surface)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
          {totals.commands === 0 && metric.key !== 'storageMb' ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted">
              No commands ran in this period.
            </div>
          ) : null}
        </div>

        <details className="mt-4 text-sm">
          <summary className="w-fit cursor-pointer rounded text-muted hover:text-ink">
            Show as table
          </summary>
          <div className="app-scroll-region mt-3 max-h-80 overflow-auto rounded-xl border border-line">
            <table className="w-full min-w-[560px] text-left">
              <caption className="sr-only">Usage per {bucketSize}, newest first</caption>
              <thead className="sticky top-0 bg-selected text-xs text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Time (UTC)
                  </th>
                  {metrics.map((item) => (
                    <th key={item.key} scope="col" className="px-4 py-3 text-right font-medium">
                      {item.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums text-copy">
                {[...points].reverse().map((point) => (
                  <tr key={point.bucketStart}>
                    <td className="whitespace-nowrap px-4 py-2">
                      {formatBucket(point.bucketStart)}
                      {bucketNote(point.bucketStart)}
                    </td>
                    {metrics.map((item) => (
                      <td key={item.key} className="px-4 py-2 text-right">
                        {formatValue(item, point[item.key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </Card>
  );
}
