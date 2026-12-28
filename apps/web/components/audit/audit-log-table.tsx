import { DataTable } from '@/components/dashboard/data-table';
import { describeActor, describeAuditEvent, type AuditLogEntry } from '@/lib/audit';
import { formatDateTime } from '@/lib/utils';

export function AuditLogTable({
  items,
  emptyMessage,
  showDatabase = true,
}: {
  items: AuditLogEntry[] | undefined;
  emptyMessage: string;
  showDatabase?: boolean;
}) {
  return (
    <DataTable
      caption="Audit events, newest first"
      items={items}
      emptyMessage={emptyMessage}
      minWidthClass="min-w-[600px]"
      columns={[
        {
          header: 'Event',
          render: (item) => {
            const { title, detail } = describeAuditEvent(item);
            return (
              <div>
                <div className="font-medium text-ink">{title}</div>
                {detail ? <div className="text-xs text-muted">{detail}</div> : null}
              </div>
            );
          },
        },
        ...(showDatabase
          ? [{ header: 'Database', render: (item: AuditLogEntry) => item.database?.name ?? '–' }]
          : []),
        {
          header: 'By',
          render: (item) => (
            <div>
              <div>{describeActor(item.actor)}</div>
              {item.ipAddress ? <div className="text-xs text-muted">{item.ipAddress}</div> : null}
            </div>
          ),
        },
        {
          header: 'Time (UTC)',
          render: (item) => <span className="whitespace-nowrap">{formatDateTime(item.createdAt)}</span>,
        },
      ]}
    />
  );
}
