'use client';

import type { ComponentType } from 'react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Database, MapPinned, Server, Sparkles, TerminalSquare } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@jostrix/ui';
import { CreateDatabaseForm } from '@/components/dashboard/create-database-form';
import { MotionPage, MotionSection, MotionSurface } from '@/components/dashboard/motion';
import { PanelSkeleton, StatusBanner } from '@/components/dashboard/state-patterns';
import { clearDashboardAnchor, scrollToDashboardAnchor } from '@/lib/dashboard-anchor';
import { useDatabases, useProjects } from '@/lib/queries';
import { formatCompactNumber, formatDecimal } from '@/lib/utils';

interface DatabaseListItem {
  id: string;
  name: string;
  status: string;
  regionCode: string;
  regionName?: string | null;
  engine: string;
  project?: {
    id: string;
    name: string;
  };
  endpointHost?: string | null;
  endpointPort?: number | null;
  tlsEndpointHost?: string | null;
  tlsEndpointPort?: number | null;
  commandCountMonth?: number | null;
  storageUsageMb?: number | null;
  p95LatencyMs?: number | null;
  connectionStringPreview?: string | null;
}

export default function DatabasesPage() {
  const projectsQuery = useProjects();
  const databasesQuery = useDatabases();

  const projects = projectsQuery.data?.items ?? [];
  const databases = ((databasesQuery.data?.items ?? []) as unknown) as DatabaseListItem[];
  const [showCreateForm, setShowCreateForm] = useState(false);

  const totalCommands = databases.reduce((sum, database) => sum + Number(database.commandCountMonth ?? 0), 0);
  const totalStorage = databases.reduce((sum, database) => sum + Number(database.storageUsageMb ?? 0), 0);
  const readyCount = databases.filter((database) => database.status === 'READY').length;
  const hasDatabases = databases.length > 0;
  const projectsUnavailable = projectsQuery.isError;
  const databasesUnavailable = databasesQuery.isError;
  const databasesValue = databasesUnavailable ? '—' : String(databases.length);
  const readyValue = databasesUnavailable ? '—' : String(readyCount);
  const commandsValue = databasesUnavailable ? '—' : formatCompactNumber(totalCommands);
  const storageValue = databasesUnavailable ? '—' : `${formatDecimal(totalStorage)} MB`;

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    if (window.location.hash !== '#create-database') {
      return;
    }

    if (hasDatabases && !showCreateForm) {
      setShowCreateForm(true);
      return;
    }

    scrollToDashboardAnchor('create-database');
  }, [projectsQuery.isLoading, databasesQuery.isLoading, projects.length, hasDatabases, showCreateForm]);

  function handleToggleCreateForm() {
    setShowCreateForm((current) => {
      const next = !current;

      if (next) {
        window.requestAnimationFrame(() => {
          scrollToDashboardAnchor('create-database');
        });
      } else {
        clearDashboardAnchor('create-database');
      }

      return next;
    });
  }

  return (
    <MotionPage>
      {!projectsQuery.isLoading && !databasesQuery.isLoading && !hasDatabases ? (
        <section id="create-database" className="scroll-mt-32">
          {projects.length ? (
            <CreateDatabaseForm
              projects={projects.map((project) => ({
                id: project.id,
                name: project.name,
              }))}
            />
          ) : projectsUnavailable ? (
            <MotionSurface>
              <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
                <CardContent className="grid gap-6 p-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
                  <div>
                    <Badge tone="neutral" className="rounded-full px-3 py-1.5">
                      Launch surface
                    </Badge>
                    <div className="mt-4 text-3xl font-semibold text-white">The create flow will appear here.</div>
                    <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
                      JoStrix keeps the launch area reserved even while the workspace data reconnects, so the
                      layout stays stable and the next step is still obvious.
                    </p>
                  </div>
                  <div className="flex justify-start lg:justify-end">
                    <Button
                      variant="secondary"
                      className="gap-2"
                      onClick={() => {
                        void projectsQuery.refetch();
                        void databasesQuery.refetch();
                      }}
                    >
                      Refresh workspace
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </MotionSurface>
          ) : (
            <StatusBanner
              tone="info"
              title="Create a project before you provision a database"
              description="Projects are the operational boundary for environments, access, and billing. Once a project exists, the launch flow appears here automatically."
              action={
                <Link href="/app/projects">
                  <Button variant="secondary">Open projects</Button>
                </Link>
              }
            />
          )}
        </section>
      ) : null}

      <MotionSection>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardHeader className="border-b border-white/10 pb-5">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <Badge tone="info" className="rounded-full px-4 py-2">
                  Database control plane
                </Badge>
                <CardTitle className="mt-4 text-3xl">Operate every runtime from one clean surface.</CardTitle>
                <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                  Create a database, inspect its private-runtime posture, and move from provisioning to access
                  details without leaving this workspace.
                </CardDescription>
              </div>

              <div className="self-start xl:self-auto">
                {projectsQuery.isLoading ? (
                  <Button className="gap-2" disabled>
                    Loading workspace
                  </Button>
                ) : projectsUnavailable ? (
                  <Button
                    className="gap-2"
                    onClick={() => {
                      void projectsQuery.refetch();
                      void databasesQuery.refetch();
                    }}
                  >
                    Refresh workspace
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : projects.length && hasDatabases ? (
                  <Button className="gap-2" onClick={handleToggleCreateForm}>
                    {showCreateForm ? 'Hide create form' : 'Create new database'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : projects.length ? (
                  <div className="rounded-[24px] border border-white/10 bg-[#101925] px-4 py-3 text-sm text-slate-300">
                    Start with the create flow below
                  </div>
                ) : (
                  <Link href="/app/projects" className="inline-flex">
                    <Button className="gap-2">
                      Create project first
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
            <SummaryMetric label="Provisioned databases" value={databasesValue} detail="Across the active organization" />
            <SummaryMetric label="Ready for traffic" value={readyValue} detail="Available for REST traffic and runtime health checks" />
            <SummaryMetric label="Monthly commands" value={commandsValue} detail="Live usage counted from active databases" />
            <SummaryMetric label="Storage footprint" value={storageValue} detail="Current storage estimate across runtimes" />
          </CardContent>
        </Card>
      </MotionSection>

      {projectsQuery.isLoading || databasesQuery.isLoading ? (
        <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <PanelSkeleton lines={5} />
          <PanelSkeleton lines={5} />
        </div>
      ) : null}

      {!projectsQuery.isLoading && !databasesQuery.isLoading ? (
        <>
          {hasDatabases && showCreateForm && projects.length ? (
            <section id="create-database" className="scroll-mt-32">
              <CreateDatabaseForm
                projects={projects.map((project) => ({
                  id: project.id,
                  name: project.name,
                }))}
              />
            </section>
          ) : null}

          {databases.length ? (
            <div className="grid gap-4 xl:grid-cols-2">
              {databases.map((database, index) => (
                <MotionSurface
                  key={database.id}
                  transition={{ delay: Math.min(index * 0.03, 0.18), duration: 0.32 }}
                >
                  <Link href={`/app/databases/${database.id}`} className="block">
                    <Card className="h-full overflow-hidden border-white/10 bg-[#0c141d] transition hover:border-white/16">
                      <CardHeader className="border-b border-white/10 pb-5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-3">
                              <CardTitle className="text-2xl">{database.name}</CardTitle>
                              <StatusBadge status={database.status} />
                            </div>
                            <CardDescription className="mt-3 text-sm leading-6">
                              {database.project?.name ?? 'Unassigned project'} • {database.regionName ?? database.regionCode}
                            </CardDescription>
                          </div>
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
                            <ArrowRight className="h-4 w-4" />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-5 p-6">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <InventoryTile
                            icon={Server}
                            label="Engine"
                            value={database.engine === 'VALKEY' ? 'Valkey-compatible' : 'Redis-compatible'}
                            detail="Client protocol profile"
                          />
                          <InventoryTile
                            icon={MapPinned}
                            label="Access model"
                            value={
                              database.tlsEndpointHost
                                ? 'TLS + REST'
                                : database.endpointHost
                                  ? 'Private TCP + REST'
                                  : 'REST only'
                            }
                            detail={
                              database.tlsEndpointHost
                                ? 'Public TLS endpoint available'
                                : database.endpointHost
                                  ? 'Plain TCP kept private/dev only'
                                  : 'Internal runtime with REST gateway'
                            }
                          />
                        </div>

                        <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
                          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Runtime posture</div>
                          <div className="mt-3 break-all font-mono text-sm leading-6 text-slate-100">
                            {database.connectionStringPreview ?? 'Internal runtime only · REST access appears after provisioning'}
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <MetricChip label="Commands" value={formatCompactNumber(Number(database.commandCountMonth ?? 0))} />
                          <MetricChip label="Storage" value={`${formatDecimal(Number(database.storageUsageMb ?? 0))} MB`} />
                          <MetricChip label="P95 latency" value={`${formatDecimal(Number(database.p95LatencyMs ?? 0))} ms`} />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </MotionSurface>
              ))}
            </div>
          ) : databasesUnavailable ? (
            <MotionSection>
              <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
                <CardContent className="grid gap-6 p-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
                  <div className="space-y-4">
                    <Badge tone="neutral" className="rounded-full px-3 py-1.5">
                      Database inventory
                    </Badge>
                    <div>
                      <div className="text-3xl font-semibold text-white">Runtime cards will appear here.</div>
                      <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
                        This area stays reserved for your database inventory, connection summaries, and health
                        signals while the workspace data refreshes.
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <MetricChip label="Commands" value="—" />
                    <MetricChip label="Storage" value="—" />
                    <MetricChip label="P95 latency" value="—" />
                  </div>
                </CardContent>
              </Card>
            </MotionSection>
          ) : projects.length ? (
            <MotionSection>
              <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
                <CardContent className="grid gap-6 p-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
                  <div className="space-y-4">
                    <Badge tone="neutral" className="rounded-full px-3 py-1.5">
                      No databases yet
                    </Badge>
                    <div>
                      <div className="text-3xl font-semibold text-white">Your first runtime will appear here.</div>
                      <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
                        Once you submit the create flow above, this page becomes your inventory view for runtime
                        status, usage, access details, and recent infrastructure activity.
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <InventoryTile
                      icon={Sparkles}
                      label="Launch"
                      value="Guided setup"
                      detail="Project, region, and engine selected in one flow"
                    />
                    <InventoryTile
                      icon={TerminalSquare}
                      label="Connect"
                      value="REST + Redis"
                      detail="See both access models in the detail view"
                    />
                    <InventoryTile
                      icon={Database}
                      label="Monitor"
                      value="Usage-ready"
                      detail="Charts and metrics appear as traffic begins"
                    />
                  </div>
                </CardContent>
              </Card>
            </MotionSection>
          ) : null}
        </>
      ) : null}
    </MotionPage>
  );
}

function SummaryMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-3 text-3xl font-semibold text-white">{value}</div>
      <div className="mt-2 text-sm leading-6 text-slate-400">{detail}</div>
    </div>
  );
}

function InventoryTile({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-[26px] border border-white/10 bg-[#101925] p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
          <div className="mt-2 text-sm font-medium text-white">{value}</div>
          <div className="mt-1 text-sm leading-6 text-slate-400">{detail}</div>
        </div>
      </div>
    </div>
  );
}

function MetricChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm font-medium text-white">{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const tone =
    status === 'READY'
      ? 'success'
      : status === 'FAILED'
        ? 'danger'
        : status === 'DELETING'
          ? 'warning'
          : 'neutral';

  return (
    <Badge
      tone={tone}
      className={cn(
        'rounded-full px-3 py-1.5 uppercase tracking-[0.18em]',
        status === 'PROVISIONING' ? 'text-slate-200' : undefined,
      )}
    >
      {status.toLowerCase()}
    </Badge>
  );
}
