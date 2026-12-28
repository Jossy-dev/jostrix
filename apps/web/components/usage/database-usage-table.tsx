'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Badge } from '@jostrix/ui';
import { DataTable } from '@/components/dashboard/data-table';
import { describeDatabaseStatus } from '@/lib/databases';
import { nearLimitRatio, type UsageDatabaseSummary } from '@/lib/usage';
import { formatLatency, formatMegabytes, formatNumber } from '@/lib/utils';
import { UsageBar } from './usage-bar';

const shownAtFirst = 10;

export function DatabaseUsageTable({
  databases,
  totalCommands,
}: {
  databases: UsageDatabaseSummary[];
  totalCommands: number;
}) {
  const [showsAll, setShowsAll] = useState(false);

  return (
    <>
      <DataTable
        caption="Usage per database, busiest first"
        items={showsAll ? databases : databases.slice(0, shownAtFirst)}
        emptyMessage="No databases match this filter."
        minWidthClass="min-w-[980px]"
        columns={[
          {
            header: 'Database',
            render: (item) => (
              <div>
                {item.deletedAt ? (
                  <span className="font-medium text-copy">{item.name}</span>
                ) : (
                  <Link
                    href={`/app/databases/${item.id}`}
                    className="font-medium text-ink underline-offset-4 hover:underline"
                  >
                    {item.name}
                  </Link>
                )}
                <div className="text-xs text-muted">{item.project.name}</div>
              </div>
            ),
          },
          {
            header: 'Commands',
            render: (item) => (
              <div className="w-36">
                <div className="text-ink">{formatNumber(item.commands)}</div>
                <UsageBar
                  label={`Share of commands run on ${item.name}`}
                  ratio={totalCommands > 0 ? item.commands / totalCommands : 0}
                  tracksLimit={false}
                  className="mt-2 h-1"
                />
              </div>
            ),
          },
          { header: 'Bandwidth', render: (item) => formatMegabytes(item.bandwidthMb) },
          {
            header: 'Memory used',
            render: (item) =>
              item.deletedAt ? (
                '–'
              ) : (
                <div className="w-36">
                  {formatMegabytes(item.storageMb)}
                  <span className="text-muted"> of {formatMegabytes(item.memoryMb)}</span>
                  {item.storageMb / item.memoryMb >= nearLimitRatio ? (
                    <div className="text-xs text-warning">Nearly full</div>
                  ) : null}
                </div>
              ),
          },
          { header: 'Average latency', render: (item) => formatLatency(item.avgLatencyMs) },
          { header: 'p95 latency*', render: (item) => formatLatency(item.p95LatencyMs) },
          {
            header: 'Status',
            render: (item) => {
              const { label, tone } = describeDatabaseStatus(item);
              return (
                <Badge tone={tone} className="whitespace-nowrap">
                  {label}
                </Badge>
              );
            },
          },
        ]}
      />
      {databases.length > shownAtFirst && !showsAll ? (
        <button
          type="button"
          onClick={() => setShowsAll(true)}
          className="flex h-12 w-full items-center border-t border-line px-5 text-sm text-ink underline-offset-4 hover:underline"
        >
          Show all {databases.length} databases
        </button>
      ) : null}
    </>
  );
}
