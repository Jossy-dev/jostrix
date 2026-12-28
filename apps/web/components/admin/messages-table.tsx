'use client';

import { Badge, Button } from '@jostrix/ui';
import { useAdminAction, useAdminList, type AdminContactMessage } from '@/lib/admin';
import { formatDateTime } from '@/lib/utils';
import { DataTable } from '@/components/dashboard/data-table';

export function MessagesTable({ search }: { search: string }) {
  const { data, error } = useAdminList<AdminContactMessage>('messages', search);
  const action = useAdminAction();

  function remove(message: AdminContactMessage) {
    if (window.confirm(`Permanently delete the message from ${message.name}?`)) {
      action.mutate({ path: `/messages/${message.id}`, method: 'DELETE', successMessage: 'Message deleted.' });
    }
  }

  return (
    <DataTable
      caption="Contact messages"
      items={data?.items}
      error={error}
      emptyMessage={search ? 'No messages match.' : 'No messages yet.'}
      minWidthClass="min-w-[640px]"
      columns={[
        {
          header: 'From',
          render: (item) => (
            <div>
              <div className="font-medium text-ink">{item.name}</div>
              <a className="text-xs text-muted underline hover:text-ink" href={`mailto:${item.email}`}>
                {item.email}
              </a>
              {item.company ? <div className="text-xs text-muted">{item.company}</div> : null}
            </div>
          ),
        },
        {
          header: 'Message',
          render: (item) => (
            <div>
              <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words leading-6">{item.message}</p>
              <div className="mt-2 flex items-center gap-3 text-xs text-muted">
                <Badge tone={item.resolvedAt ? 'neutral' : 'warning'}>
                  {item.resolvedAt ? 'resolved' : 'open'}
                </Badge>
                {formatDateTime(item.createdAt)}
              </div>
            </div>
          ),
        },
        {
          header: 'Actions',
          render: (item) => (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={action.isPending}
                onClick={() =>
                  action.mutate({
                    path: `/messages/${item.id}`,
                    method: 'PATCH',
                    body: { resolved: !item.resolvedAt },
                    successMessage: item.resolvedAt ? 'Message reopened.' : 'Message resolved.',
                  })
                }
              >
                {item.resolvedAt ? 'Reopen' : 'Resolve'}
              </Button>
              <Button size="sm" variant="danger" disabled={action.isPending} onClick={() => remove(item)}>
                Delete
              </Button>
            </div>
          ),
        },
      ]}
    />
  );
}
