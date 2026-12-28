import Link from 'next/link';
import { Badge } from '@jostrix/ui';
import { describeDatabaseStatus } from '@/lib/databases';
import type { DatabaseSummary } from '@/lib/queries';
import { formatCompactNumber, formatMegabytes } from '@/lib/utils';
import { DataTable } from './data-table';

export function DatabaseStatusBadge({ database }: { database: Pick<DatabaseSummary, 'status' | 'suspensionReason'> }) {
  const { label, tone } = describeDatabaseStatus(database);
  return (
    <Badge tone={tone} className="whitespace-nowrap">
      {label}
    </Badge>
  );
}

export function DatabaseList({
  databases,
  showProject = true,
  emptyMessage = 'No databases yet.',
}: {
  databases: DatabaseSummary[];
  showProject?: boolean;
  emptyMessage?: string;
}) {
  return (
    <DataTable
      caption="Databases"
      items={databases}
      emptyMessage={emptyMessage}
      minWidthClass="min-w-[560px]"
      columns={[
        {
          header: 'Name',
          render: (item) => (
            <div>
              <Link
                href={`/app/databases/${item.id}`}
                className="font-medium text-ink underline-offset-4 hover:underline"
              >
                {item.name}
              </Link>
              {showProject && item.project ? <div className="text-xs text-muted">{item.project.name}</div> : null}
            </div>
          ),
        },
        { header: 'Status', render: (item) => <DatabaseStatusBadge database={item} /> },
        { header: 'Commands this month', render: (item) => formatCompactNumber(item.commandCountMonth ?? 0) },
        {
          header: 'Memory used',
          render: (item) => `${formatMegabytes(item.storageUsageMb ?? 0)} of ${formatMegabytes(item.memoryMb)}`,
        },
      ]}
    />
  );
}
