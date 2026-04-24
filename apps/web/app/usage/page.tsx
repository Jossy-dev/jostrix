'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { ArrowLeftRight, Database, FolderKanban, RadioTower, Waves } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@jostrix/ui';
import { MotionPage, MotionSection, MotionSurface } from '@/components/dashboard/motion';
import { PanelSkeleton } from '@/components/dashboard/state-patterns';
import { UsageChart } from '@/components/dashboard/usage-chart';
import { apiRequest } from '@/lib/api';
import { useDatabases, useProjects } from '@/lib/queries';
import { buildComparisonChartData, buildUsageWorkspaceModel, type DatabaseUsageRecord } from '@/lib/usage';
import { formatCompactNumber, formatDecimal } from '@/lib/utils';

interface UsageResponse {
  summary: {
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    p95Ms?: number;
    p99Ms?: number;
  };
  points: {
    bucketStart: string;
    commands: number;
    bandwidthMb?: number;
    storageMb?: number;
  }[];
}

export default function UsagePage() {
  const projectsQuery = useProjects();
  const databasesQuery = useDatabases();
  const projects = projectsQuery.data?.items ?? [];
  const databases = databasesQuery.data?.items ?? [];
  const [primaryScopeId, setPrimaryScopeId] = useState('total');
  const [compareScopeId, setCompareScopeId] = useState('');

  const usageQueries = useQueries({
    queries: databases.map((database) => ({
      queryKey: ['database-usage', database.id],
      queryFn: () => apiRequest<UsageResponse>(`/databases/${database.id}/usage`),
      enabled: Boolean(database.id),
      staleTime: 30_000,
    })),
  });

  const usageRecords = useMemo(
    () =>
      usageQueries.flatMap((query, index) => {
        const database = databases[index];

        if (!database || !query.data) {
          return [];
        }

        return [
          {
            databaseId: database.id,
            summary: query.data.summary,
            points: query.data.points,
          } satisfies DatabaseUsageRecord,
        ];
      }),
    [databases, usageQueries],
  );

  const usageModel = useMemo(
    () => buildUsageWorkspaceModel(projects, databases, usageRecords),
    [projects, databases, usageRecords],
  );

  useEffect(() => {
    if (!usageModel.scopes[primaryScopeId]) {
      setPrimaryScopeId('total');
    }
  }, [primaryScopeId, usageModel.scopes]);

  useEffect(() => {
    if (!compareScopeId) {
      return;
    }

    if (!usageModel.scopes[compareScopeId] || compareScopeId === primaryScopeId) {
      setCompareScopeId('');
    }
  }, [compareScopeId, primaryScopeId, usageModel.scopes]);

  const selectedScope = usageModel.scopes[primaryScopeId] ?? usageModel.scopes.total;
  const compareScope = compareScopeId ? usageModel.scopes[compareScopeId] ?? null : null;
  const comparisonChartData = selectedScope ? buildComparisonChartData(selectedScope, compareScope) : [];
  const chartSeries = compareScope
    ? [
        { key: 'primary', label: selectedScope.label, color: '#ffffff' },
        { key: 'compare', label: compareScope.label, color: '#7dd3fc' },
      ]
    : [{ key: 'primary', label: selectedScope?.label ?? 'Usage', color: '#ffffff' }];

  const usageLoading =
    projectsQuery.isLoading ||
    databasesQuery.isLoading ||
    (databases.length > 0 && usageQueries.some((query) => query.isLoading));

  const usageUnavailable =
    projectsQuery.isError ||
    databasesQuery.isError ||
    usageQueries.some((query) => query.isError);

  const compareOptions = usageModel.options.filter((option) => option.id !== primaryScopeId);
  const selectedDatabaseCount = selectedScope?.databaseCount ?? 0;
  const comparedDatabaseCount = compareScope?.databaseCount ?? 0;
  const commandDelta = compareScope ? selectedScope.commands - compareScope.commands : 0;

  if (!projects.length && !projectsQuery.isLoading && !projectsQuery.isError) {
    return (
      <EmptyState
        title="No projects yet"
        description="Create a project first, then JoStrix will start organizing usage across your Redis workspaces here."
      />
    );
  }

  if (usageLoading) {
    return (
      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <PanelSkeleton lines={5} />
        <PanelSkeleton lines={5} />
      </div>
    );
  }

  return (
    <MotionPage>
      <MotionSection>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardHeader className="border-b border-white/10 pb-5">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <Badge tone="info" className="rounded-full px-4 py-2">
                  Usage
                </Badge>
                <CardTitle className="mt-4 text-3xl">Track total usage or zoom into a project.</CardTitle>
                <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                  Start from the full JoStrix footprint, narrow to a specific project when you need focus, or
                  compare two scopes side by side without losing context.
                </CardDescription>
              </div>

              <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
                <SummaryPill label="Projects" value={String(projects.length)} />
                <SummaryPill label="Redis databases" value={String(databases.length)} />
              </div>
            </div>
          </CardHeader>
        </Card>
      </MotionSection>

      <div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
        <MotionSurface>
          <Card className="h-full overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10 pb-5">
              <CardTitle className="text-2xl">Usage scope</CardTitle>
              <CardDescription>Select a project focus and optionally compare it against another project.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 p-6">
              <FilterField label="Primary view">
                <select
                  className="h-12 w-full rounded-2xl border border-white/10 bg-[#101925] px-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20"
                  value={primaryScopeId}
                  onChange={(event) => setPrimaryScopeId(event.target.value)}
                >
                  {usageModel.options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </FilterField>

              <FilterField label="Compare with">
                <select
                  className="h-12 w-full rounded-2xl border border-white/10 bg-[#101925] px-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20"
                  value={compareScopeId}
                  onChange={(event) => setCompareScopeId(event.target.value)}
                >
                  <option value="">No comparison</option>
                  {compareOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </FilterField>

              <div className="grid gap-3 md:grid-cols-2">
                <ScopeCard
                  label="Primary"
                  title={selectedScope.label}
                  commands={selectedScope.commands}
                  databases={selectedDatabaseCount}
                  tone="primary"
                />
                <ScopeCard
                  label="Compare"
                  title={compareScope?.label ?? 'Not selected'}
                  commands={compareScope?.commands ?? 0}
                  databases={comparedDatabaseCount}
                  tone="compare"
                  muted={!compareScope}
                />
              </div>

              <div className="rounded-[24px] border border-white/10 bg-[#101925] p-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Comparison signal
                </div>
                <div className="mt-3 text-2xl font-semibold text-white">
                  {compareScope ? `${formatCompactNumber(Math.abs(commandDelta))} commands` : 'Pick a second scope'}
                </div>
                <div className="mt-2 text-sm leading-6 text-slate-400">
                  {compareScope
                    ? commandDelta >= 0
                      ? `${selectedScope.label} is ahead of ${compareScope.label} in the current monthly total.`
                      : `${compareScope.label} is ahead of ${selectedScope.label} in the current monthly total.`
                    : 'Add a second project or compare against Total to see relative command volume.'}
                </div>
              </div>
            </CardContent>
          </Card>
        </MotionSurface>

        <MotionSurface>
          <div className="grid gap-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <UsageMetric
                icon={RadioTower}
                label="Commands"
                value={formatCompactNumber(selectedScope.commands)}
                detail={`${selectedScope.label} monthly total`}
              />
              <UsageMetric
                icon={Waves}
                label="Bandwidth"
                value={`${formatDecimal(selectedScope.bandwidthMb)} MB`}
                detail="Estimated transferred data"
              />
              <UsageMetric
                icon={Database}
                label="Storage"
                value={`${formatDecimal(selectedScope.storageMb)} MB`}
                detail="Current stored footprint"
              />
              <UsageMetric
                icon={FolderKanban}
                label="Databases"
                value={String(selectedScope.databaseCount)}
                detail={selectedScope.id === 'total' ? 'Across all active projects' : `Inside ${selectedScope.label}`}
              />
            </div>

            <UsageChart
              title={compareScope ? 'Command comparison' : 'Command timeline'}
              description={
                compareScope
                  ? `${selectedScope.label} compared with ${compareScope.label}.`
                  : `${selectedScope.label} command volume over the latest reporting buckets.`
              }
              data={comparisonChartData}
              series={chartSeries}
            />
          </div>
        </MotionSurface>
      </div>

      <section className="space-y-4">
        <div>
          <div className="text-lg font-semibold text-white">Project breakdown</div>
          <div className="text-sm text-slate-400">
            Use these cards to jump directly into a project view or compare two projects without resetting the page.
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          {projects.map((project) => {
            const projectScope = usageModel.scopes[project.id];
            const selected = primaryScopeId === project.id;
            const compared = compareScopeId === project.id;

            return (
              <MotionSurface key={project.id}>
                <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
                  <CardHeader className="border-b border-white/10 pb-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle className="text-2xl">{project.name}</CardTitle>
                          {selected ? (
                            <Badge tone="info" className="rounded-full px-3 py-1.5">
                              Selected
                            </Badge>
                          ) : null}
                          {compared ? (
                            <Badge tone="neutral" className="rounded-full px-3 py-1.5">
                              Comparing
                            </Badge>
                          ) : null}
                        </div>
                        <CardDescription className="mt-3 text-sm leading-6">
                          {project.description ?? 'Redis project'}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 p-6">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <BreakdownMetric label="Commands" value={formatCompactNumber(projectScope?.commands ?? 0)} />
                      <BreakdownMetric label="Bandwidth" value={`${formatDecimal(projectScope?.bandwidthMb ?? 0)} MB`} />
                      <BreakdownMetric label="Storage" value={`${formatDecimal(projectScope?.storageMb ?? 0)} MB`} />
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant={selected ? 'secondary' : 'primary'}
                        className="gap-2"
                        onClick={() => {
                          setPrimaryScopeId(project.id);
                          if (compareScopeId === project.id) {
                            setCompareScopeId('');
                          }
                        }}
                      >
                        View project
                      </Button>
                      <Button
                        variant="secondary"
                        className="gap-2"
                        disabled={primaryScopeId === project.id}
                        onClick={() => {
                          setCompareScopeId(project.id);
                        }}
                      >
                        Compare
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </MotionSurface>
            );
          })}
        </div>
      </section>

      {usageUnavailable ? (
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardContent className="p-6 text-sm leading-7 text-slate-400">
            Some usage sources are temporarily unavailable. The totals stay visible, and the page will fill in
            more detail as the control plane reconnects.
          </CardContent>
        </Card>
      ) : null}
    </MotionPage>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="space-y-2 text-sm text-slate-300">
      <span>{label}</span>
      {children}
    </label>
  );
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-[#101925] px-4 py-3">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-2 text-lg font-semibold text-white">{value}</div>
    </div>
  );
}

function ScopeCard({
  label,
  title,
  commands,
  databases,
  tone,
  muted = false,
}: {
  label: string;
  title: string;
  commands: number;
  databases: number;
  tone: 'primary' | 'compare';
  muted?: boolean;
}) {
  const accentClass = tone === 'primary' ? 'text-white' : 'text-sky-300';

  return (
    <div className="rounded-[24px] border border-white/10 bg-[#101925] p-4">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className={`mt-2 text-lg font-semibold ${muted ? 'text-slate-500' : accentClass}`}>{title}</div>
      <div className="mt-3 text-sm text-slate-300">{formatCompactNumber(commands)} commands</div>
      <div className="mt-1 text-xs text-slate-500">{databases} databases in scope</div>
    </div>
  );
}

function UsageMetric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Database;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-[#101925] text-white">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
            <div className="mt-2 text-2xl font-semibold text-white">{value}</div>
            <div className="mt-1 text-sm leading-6 text-slate-400">{detail}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function BreakdownMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-[#101925] px-4 py-3">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm font-medium text-white">{value}</div>
    </div>
  );
}
