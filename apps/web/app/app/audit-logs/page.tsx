'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@jostrix/ui';
import { useAuditLogs } from '@/lib/queries';
import { formatDate } from '@/lib/utils';

export default function AuditLogsPage() {
  const { data } = useAuditLogs();

  if (!(data?.items ?? []).length) {
    return (
      <EmptyState
        title="No audit activity yet"
        description="Audit records appear after project changes, database mutations, credential rotation, or API key activity."
      />
    );
  }

  return (
    <div className="space-y-4">
      {(data?.items ?? []).map((item) => (
        <Card key={String(item.id)}>
          <CardHeader>
            <CardTitle>{String(item.action)}</CardTitle>
            <CardDescription>
              {String(item.targetType)} · {String(item.targetId)}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-slate-400">{formatDate(String(item.createdAt))}</CardContent>
        </Card>
      ))}
    </div>
  );
}
