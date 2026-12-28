'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Card, CardDescription, CardHeader, CardTitle, EmptyState, buttonClasses, cn } from '@jostrix/ui';
import { PageHeader } from '@/components/dashboard/page-header';
import { PanelSkeleton, QueryErrorCard, StatusBanner } from '@/components/dashboard/state-patterns';
import { AllowanceCard } from '@/components/usage/allowance-card';
import { DatabaseUsageTable } from '@/components/usage/database-usage-table';
import { UsageTrends } from '@/components/usage/usage-trends';
import { useDatabases, useProjects, useUsage } from '@/lib/queries';
import { getUsageAlert, usageRanges, type UsageRange, type UsageScope } from '@/lib/usage';
import { formatDateTime } from '@/lib/utils';

/** Reads the filter's `projectId:…` or `databaseId:…` value. */
function parseScope(value: string): UsageScope {
  const [key, id] = value.split(':');
  return key && id ? { [key]: id } : {};
}

export default function UsagePage() {
  const [range, setRange] = useState<UsageRange>('7d');
  const linkedDatabase = useSearchParams().get('databaseId');
  const [scopeValue, setScopeValue] = useState(linkedDatabase ? `databaseId:${linkedDatabase}` : '');
  const scope = parseScope(scopeValue);
  const usageQuery = useUsage(range, scope);
  const report = usageQuery.data;

  if (!report) {
    return usageQuery.isError ? (
      <QueryErrorCard
        title="Usage could not be loaded"
        description={usageQuery.error.message}
        onRetry={() => void usageQuery.refetch()}
      />
    ) : (
      <div className="space-y-6">
        <PanelSkeleton lines={2} />
        <PanelSkeleton lines={5} />
      </div>
    );
  }

  const alert = getUsageAlert(report);
  const hasDatabases = report.allowance.databases.used > 0 || report.databases.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Usage" />
      {alert ? (
        <StatusBanner
          {...alert}
          action={
            <Link href="/app/billing" className={buttonClasses({ size: 'sm', className: 'shrink-0' })}>
              See plans
            </Link>
          }
        />
      ) : null}

      <AllowanceCard report={report} />

      {hasDatabases || scopeValue ? (
        <>
          <UsageFilters
            range={range}
            onRangeChange={setRange}
            scopeValue={scopeValue}
            onScopeChange={setScopeValue}
            lastMeteredAt={report.lastMeteredAt}
          />
          {usageQuery.isError ? (
            <StatusBanner
              tone="warning"
              title="These numbers may be out of date"
              description="The latest usage could not be loaded. We keep trying in the background."
            />
          ) : null}
          <div
            className={cn('space-y-6 transition-opacity', usageQuery.isPlaceholderData && 'opacity-50')}
            aria-busy={usageQuery.isPlaceholderData}
          >
            <UsageTrends report={report} />
            <Card className="overflow-hidden border-line bg-surface">
              <CardHeader className="border-b border-line">
                <CardTitle>Databases</CardTitle>
                <CardDescription>Busiest first, for the selected period.</CardDescription>
              </CardHeader>
              <DatabaseUsageTable
                databases={report.databases}
                totalCommands={report.totals.commands}
              />
              <p className="border-t border-line px-5 py-4 text-xs leading-5 text-muted">
                Latency is measured inside the engine and leaves out network time. *p95 covers all
                commands since the database last started, not only the selected period.
              </p>
            </Card>
          </div>
        </>
      ) : (
        <EmptyState
          title="No usage yet"
          action={
            <Link href="/app" className={buttonClasses()}>
              Create a database
            </Link>
          }
        />
      )}

    </div>
  );
}

function UsageFilters({
  range,
  onRangeChange,
  scopeValue,
  onScopeChange,
  lastMeteredAt,
}: {
  range: UsageRange;
  onRangeChange: (range: UsageRange) => void;
  scopeValue: string;
  onScopeChange: (value: string) => void;
  lastMeteredAt: string | null;
}) {
  const projects = useProjects().data?.items ?? [];
  const databases = useDatabases().data?.items ?? [];

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="group"
        aria-label="Period"
        className="flex rounded-xl border border-line bg-surface p-1"
      >
        {usageRanges.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={range === option.value}
            onClick={() => onRangeChange(option.value)}
            className={cn(
              'h-9 rounded-lg px-3 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
              range === option.value ? 'bg-selected text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
      <select
        aria-label="Project or database"
        value={scopeValue}
        onChange={(event) => onScopeChange(event.target.value)}
        className="h-11 max-w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-line"
      >
        <option value="">All databases</option>
        {projects.length > 0 ? (
          <optgroup label="Projects">
            {projects.map((project) => (
              <option key={project.id} value={`projectId:${project.id}`}>
                {project.name}
              </option>
            ))}
          </optgroup>
        ) : null}
        {databases.length > 0 ? (
          <optgroup label="Databases">
            {databases.map((database) => (
              <option key={database.id} value={`databaseId:${database.id}`}>
                {database.name}
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>
      <span className="text-xs text-muted sm:ml-auto">
        {lastMeteredAt ? `Last measured ${formatDateTime(lastMeteredAt)} UTC` : 'Not measured yet'}
      </span>
    </div>
  );
}
