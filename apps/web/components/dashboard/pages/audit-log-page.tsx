'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button, Card, cn } from '@jostrix/ui';
import { AuditLogTable } from '@/components/audit/audit-log-table';
import { PageHeader } from '@/components/dashboard/page-header';
import { QueryErrorCard } from '@/components/dashboard/state-patterns';
import { auditTargetTypes, type AuditTargetType } from '@/lib/audit';
import { useAuditLogs, useCan, useDatabases, useMe } from '@/lib/queries';

const selectClass =
  'h-11 max-w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-line';

export default function AuditLogPage() {
  const [targetType, setTargetType] = useState<AuditTargetType | ''>('');
  const [databaseId, setDatabaseId] = useState(useSearchParams().get('databaseId') ?? '');
  const isKnown = Boolean(useMe().data);
  const canRead = useCan('audit:read');
  const databases = useDatabases().data?.items ?? [];
  const logs = useAuditLogs({
    ...(targetType ? { targetType } : {}),
    ...(databaseId ? { databaseId } : {}),
  });
  const isFiltered = Boolean(targetType || databaseId);

  if (isKnown && !canRead) {
    return (
      <div className="space-y-6">
        <PageHeader title="Audit log" />
        <p className="text-sm text-muted">Your role cannot see the audit log. Ask an owner or admin.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Audit log" />
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Type of event"
          value={targetType}
          onChange={(event) => setTargetType(event.target.value as AuditTargetType | '')}
          className={selectClass}
        >
          <option value="">All events</option>
          {auditTargetTypes.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Database"
          value={databaseId}
          onChange={(event) => setDatabaseId(event.target.value)}
          className={selectClass}
        >
          <option value="">All databases</option>
          {databases.map((database) => (
            <option key={database.id} value={database.id}>
              {database.name}
            </option>
          ))}
        </select>
      </div>

      {logs.isError && !logs.data ? (
        <QueryErrorCard
          title="The audit log could not be loaded"
          description={logs.error.message}
          onRetry={() => void logs.refetch()}
        />
      ) : (
        <Card
          className={cn(
            'overflow-hidden border-line bg-surface transition-opacity',
            logs.isPlaceholderData && 'opacity-50',
          )}
        >
          <AuditLogTable
            items={logs.data?.pages.flatMap((page) => page.items)}
            emptyMessage={
              isFiltered
                ? 'No events match these filters.'
                : 'Nothing has happened yet.'
            }
          />
          {logs.hasNextPage ? (
            <div className="border-t border-line p-4 text-center">
              <Button
                variant="secondary"
                size="sm"
                disabled={logs.isFetchingNextPage}
                onClick={() => void logs.fetchNextPage()}
              >
                {logs.isFetchingNextPage ? 'Loading…' : 'Load older events'}
              </Button>
            </div>
          ) : null}
        </Card>
      )}
    </div>
  );
}
