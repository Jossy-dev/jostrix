'use client';

import { useDeferredValue, useState } from 'react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from '@jostrix/ui';
import { DatabasesTable, UsersTable, WorkspacesTable } from '@/components/admin/admin-tables';
import { MessagesTable } from '@/components/admin/messages-table';
import { PageHeader } from '@/components/dashboard/page-header';
import { PanelSkeleton, QueryErrorCard, StatusBanner } from '@/components/dashboard/state-patterns';
import { useAdminOverview, type AdminOverview } from '@/lib/admin';
import { ApiError } from '@/lib/api';
import { formatCompactNumber, formatDateTime, formatDecimal } from '@/lib/utils';

const views = {
  workspaces: { label: 'Workspaces', Table: WorkspacesTable },
  databases: { label: 'Databases', Table: DatabasesTable },
  users: { label: 'Users', Table: UsersTable },
  messages: { label: 'Messages', Table: MessagesTable },
} as const;

type View = keyof typeof views;

export default function AdminPage() {
  const [view, setView] = useState<View>('workspaces');
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const query = useAdminOverview();
  const overview = query.data;

  if (!overview) {
    if (!query.isError) {
      return <PanelSkeleton lines={4} />;
    }
    const isRefused = query.error instanceof ApiError && [401, 403, 404].includes(query.error.status);
    return isRefused ? (
      <div className="space-y-6">
        <PageHeader title="Service admin" />
        <p className="text-sm text-muted">Sign in with a service administrator account to use this page.</p>
      </div>
    ) : (
      <QueryErrorCard
        title="Service admin could not be loaded"
        description={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const { Table } = views[view];

  return (
    <div className="space-y-6">
      <PageHeader title="Service admin" />
      {query.isError ? <StatusBanner tone="warning" title="These numbers may be out of date" /> : null}
      <OverviewPanel overview={overview} />

      <Card className="overflow-hidden border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line p-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a list">
            {(Object.keys(views) as View[]).map((key) => (
              <Button
                key={key}
                size="sm"
                variant={key === view ? 'primary' : 'secondary'}
                aria-pressed={key === view}
                onClick={() => setView(key)}
              >
                {views[key].label}
                {key === 'messages' && overview.openMessages ? ` (${overview.openMessages} open)` : null}
              </Button>
            ))}
          </div>
          <Input
            type="search"
            aria-label={`Search ${views[view].label.toLowerCase()}`}
            placeholder="Search by name or email"
            className="w-full sm:w-72"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Table search={deferredSearch} />
      </Card>

      {overview.failedTasks.length ? <FailedTasks tasks={overview.failedTasks} /> : null}
    </div>
  );
}

function OverviewPanel({ overview }: { overview: AdminOverview }) {
  const { databases, usage } = overview;
  const needsAttention = (databases.byStatus.FAILED ?? 0) + (databases.byStatus.PAUSED ?? 0);

  return (
    <Card className="border-line bg-surface">
      <CardContent className="grid gap-8 p-6 lg:grid-cols-[1fr_1fr]">
        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          <Figure label="Users" value={formatCompactNumber(overview.users)} />
          <Figure label="Workspaces" value={formatCompactNumber(overview.organizations)} />
          <Figure label="Databases" value={formatCompactNumber(databases.total)} />
          <Figure label="Failed or suspended" value={formatCompactNumber(needsAttention)} />
          <Figure label="Commands this month" value={formatCompactNumber(usage.commands)} />
          <Figure label="Bandwidth this month" value={`${formatDecimal(usage.bandwidthMb)} MB`} />
        </dl>

        <div className="space-y-5">
          {overview.hosts.map((host) => (
            <div key={host.id}>
              <div className="flex justify-between gap-4 text-sm">
                <span className="font-medium text-ink">{host.name}</span>
                <span className="tabular-nums text-muted">
                  {host.allocatedMb} of {host.capacityMb} MB promised
                </span>
              </div>
              <progress
                aria-label={`Memory promised on ${host.name}`}
                className="mt-3 h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-success [&::-webkit-progress-bar]:bg-selected [&::-webkit-progress-value]:bg-success"
                max={host.capacityMb}
                value={host.allocatedMb}
              />
              <p className="mt-2 text-xs text-muted">
                {host.databases} databases use {formatDecimal(host.usedMb)} MB. New ones are refused once all memory is
                promised.
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums text-ink">{value}</dd>
    </div>
  );
}

function FailedTasks({ tasks }: { tasks: AdminOverview['failedTasks'] }) {
  return (
    <Card className="border-line bg-surface">
      <CardHeader>
        <CardTitle>Recent failures</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-line pt-0">
        {tasks.map((task) => (
          <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
            <div>
              <div className="text-ink">
                {task.databaseName} <span className="text-muted">in {task.organizationName}</span>
              </div>
              <div className="mt-1 text-muted">{task.errorMessage ?? 'No details recorded'}</div>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted">
              <Badge tone="danger">{task.type.replaceAll('_', ' ').toLowerCase()}</Badge>
              {formatDateTime(task.createdAt)}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
