'use client';

import type { ComponentType, FormEvent } from 'react';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  Clock3,
  Copy,
  Globe2,
  KeyRound,
  MapPinned,
  RefreshCcw,
  Server,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, cn } from '@jostrix/ui';
import { MotionPage, MotionSection, MotionSurface, PresenceSwap } from '@/components/dashboard/motion';
import { RunCommandPanel } from '@/components/dashboard/run-command-panel';
import { SecureValueField } from '@/components/dashboard/secure-value-field';
import { PanelSkeleton, StatusBanner } from '@/components/dashboard/state-patterns';
import { UsageChart } from '@/components/dashboard/usage-chart';
import { apiRequest } from '@/lib/api';
import {
  copyTextToClipboard,
  formatCompactNumber,
  formatDate,
  formatDateTime,
  formatDecimal,
  formatLatency,
} from '@/lib/utils';
import { toast } from 'sonner';

interface DatabaseDetailResponse {
  database: {
    id: string;
    name: string;
    slug: string;
    createdAt: string;
    regionName?: string | null;
    regionCode: string;
    status: string;
    engine: string;
    commandCountMonth?: number | null;
    storageUsageMb?: number | null;
    bandwidthUsageMb?: number | null;
    p95LatencyMs?: number | null;
    p99LatencyMs?: number | null;
    connectionStringPreview: string;
    restUrl: string;
    host?: string | null;
    port?: number | null;
    tlsHost?: string | null;
    tlsPort?: number | null;
    connections: {
      rest: {
        url: string;
      };
      rediss: {
        host: string;
        port: number;
        connectionStringPreview: string;
      } | null;
      redis: {
        host: string;
        port: number;
        connectionStringPreview: string;
      } | null;
      preferredConnectionStringPreview: string;
    };
    lastHealthCheckAt?: string | null;
    project?: {
      id: string;
      name: string;
      slug: string;
    };
    tokenPreview?: string | null;
    redisPasswordPreview?: string | null;
    recentTasks?: {
      id: string;
      type: string;
      status: string;
      createdAt: string;
      finishedAt?: string | null;
      errorMessage?: string | null;
    }[];
  };
}

interface UsageResponse {
  points: {
    bucketStart: string;
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
    p99LatencyMs: number;
  }[];
  summary: {
    commands: number;
    bandwidthMb: number;
    storageMb: number;
    p95Ms: number;
    p99Ms: number;
  };
}

interface RotatedCredentialResponse {
  credentials: {
    redisPassword: string;
    restToken: string;
    connectionString: string;
    redissConnectionString?: string | null;
    redisConnectionString?: string | null;
    restUrl: string;
  };
}

interface HealthCheckResponse {
  health: {
    status: string;
    ok: boolean;
    response: string | null;
    durationMs: number | null;
    checkedAt: string;
    databaseStatus: string;
  };
}

function maskConnectionString(value?: string | null) {
  if (!value) {
    return null;
  }

  return value.replace(/:(?!.*:)[^@]+@/, ':••••••••@');
}

function maskCurlSnippet(value?: string | null) {
  if (!value) {
    return null;
  }

  return value.replace(/Bearer\s+[^\s"]+/i, 'Bearer ••••••••');
}

export default function DatabaseDetailPage() {
  const params = useParams<{ databaseId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [revealedCredentials, setRevealedCredentials] = useState<RotatedCredentialResponse['credentials'] | null>(null);
  const [rotating, setRotating] = useState(false);
  const [healthChecking, setHealthChecking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirmValue, setDeleteConfirmValue] = useState('');

  const databaseQuery = useQuery({
    queryKey: ['database', params.databaseId],
    queryFn: () => apiRequest<DatabaseDetailResponse>(`/databases/${params.databaseId}`),
  });

  const usageQuery = useQuery({
    queryKey: ['database-usage', params.databaseId],
    queryFn: () => apiRequest<UsageResponse>(`/databases/${params.databaseId}/usage`),
  });

  const database = databaseQuery.data?.database;
  const usage = usageQuery.data;
  const canDelete = deleteConfirmValue.trim() === database?.name;

  async function handleCopy(label: string, value: string | null | undefined) {
    if (!value) {
      toast.error(`${label} is not available yet`);
      return;
    }

    try {
      await copyTextToClipboard(value);
      toast.success(`${label} copied`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to copy value');
    }
  }

  async function handleRotateCredentials() {
    setRotating(true);

    try {
      const result = await apiRequest<RotatedCredentialResponse>(`/databases/${params.databaseId}/rotate-credentials`, {
        method: 'POST',
        body: JSON.stringify({}),
      });

      setRevealedCredentials(result.credentials);
      toast.success('Fresh credentials issued. Copy them now.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['database', params.databaseId] }),
        queryClient.invalidateQueries({ queryKey: ['databases'] }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to rotate credentials');
    } finally {
      setRotating(false);
    }
  }

  async function handleHealthCheck() {
    setHealthChecking(true);

    try {
      const result = await apiRequest<HealthCheckResponse>(`/databases/${params.databaseId}/health-check`, {
        method: 'POST',
        body: JSON.stringify({}),
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['database', params.databaseId] }),
        queryClient.invalidateQueries({ queryKey: ['databases'] }),
        queryClient.invalidateQueries({ queryKey: ['project-database-detail'] }),
      ]);

      if (result.health.ok) {
        toast.success(
          result.health.durationMs != null
            ? `Runtime responded in ${formatDecimal(result.health.durationMs)} ms.`
            : 'Runtime responded successfully.',
        );
      } else {
        toast.error('Health check completed, but the private runtime did not answer successfully.');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to run runtime health check');
    } finally {
      setHealthChecking(false);
    }
  }

  async function handleDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (deleteConfirmValue.trim() !== database?.name) {
      toast.error('Type the database name exactly to continue.');
      return;
    }

    setDeleting(true);

    try {
      await apiRequest(`/databases/${params.databaseId}`, {
        method: 'DELETE',
        body: JSON.stringify({}),
      });

      toast.success('Deletion requested. The runtime is moving into the queue.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['databases'] }),
        queryClient.invalidateQueries({ queryKey: ['database', params.databaseId] }),
      ]);
      router.push('/app/databases');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to delete database');
    } finally {
      setDeleting(false);
    }
  }

  if (databaseQuery.isLoading) {
    return (
      <MotionPage>
        <PanelSkeleton lines={4} />
        <div className="grid gap-6 xl:grid-cols-[1.16fr_0.84fr]">
          <PanelSkeleton lines={6} />
          <PanelSkeleton lines={6} />
        </div>
        <PanelSkeleton lines={5} />
      </MotionPage>
    );
  }

  if (databaseQuery.isError || !database) {
    return (
      <MotionPage>
        <MotionSection>
          <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
            <CardContent className="grid gap-6 p-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
              <div>
                <Badge tone="neutral" className="rounded-full px-3 py-1.5">
                  Database detail
                </Badge>
                <div className="mt-4 text-3xl font-semibold text-white">The runtime surface will appear here.</div>
                <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
                  Connection details, usage, recent activity, and maintenance controls stay reserved in this
                  layout even when the selected database is not available yet.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                <Link href="/app/databases">
                  <Button variant="secondary">Back to databases</Button>
                </Link>
                <Button onClick={() => void databaseQuery.refetch()}>Refresh detail</Button>
              </div>
            </CardContent>
          </Card>
        </MotionSection>
      </MotionPage>
    );
  }

  const restCommandSnippet = revealedCredentials
    ? `curl -X POST "${database.connections.rest.url}/ping" -H "Authorization: Bearer ${revealedCredentials.restToken}" -H "Content-Type: application/json" -d '{"args":[]}'`
    : null;
  const redissValue = revealedCredentials?.redissConnectionString ?? null;
  const redissPreview =
    database.connections.rediss?.connectionStringPreview ?? maskConnectionString(redissValue);
  const redisValue = revealedCredentials?.redisConnectionString ?? null;
  const redisPreview =
    database.connections.redis?.connectionStringPreview ?? maskConnectionString(redisValue);
  const runtimeAccess = database.connections.rediss
    ? 'TLS endpoint + REST'
    : database.connections.redis
      ? 'Private TCP + REST'
      : 'Internal runtime + REST';

  return (
    <MotionPage>
      <MotionSection>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardHeader className="border-b border-white/10 pb-5">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <Link href="/app/databases" className="inline-flex">
                  <Button variant="ghost" className="gap-2 px-0 text-slate-300 hover:bg-transparent hover:text-white">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                </Link>
                <div className="flex flex-wrap items-center gap-3">
                  <Badge tone="info" className="rounded-full px-4 py-2">
                    Database detail
                  </Badge>
                  <StatusBadge status={database.status} />
                </div>
                <CardTitle className="mt-4 text-3xl">{database.name}</CardTitle>
                <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                  {database.project?.name ?? 'Project'} • {database.regionName ?? database.regionCode} • created{' '}
                  {formatDate(database.createdAt)}
                </CardDescription>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  className="gap-2"
                  onClick={() => void handleCopy('REST endpoint', database.connections.rest.url)}
                >
                  <Copy className="h-4 w-4" />
                  Copy REST URL
                </Button>
                <Button
                  variant="secondary"
                  className="gap-2"
                  onClick={() => void handleHealthCheck()}
                  disabled={healthChecking || database.status === 'DELETING'}
                >
                  {healthChecking ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  {healthChecking ? 'Checking runtime' : 'Run health check'}
                </Button>
                <Button
                  className="gap-2"
                  onClick={() => void handleRotateCredentials()}
                  disabled={rotating || database.status !== 'READY'}
                >
                  {rotating ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  {rotating ? 'Issuing fresh credentials' : 'Rotate and reveal'}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
            <HeroMetric label="Monthly commands" value={formatCompactNumber(Number(database.commandCountMonth ?? 0))} detail="Counted from metered traffic" />
            <HeroMetric label="Storage estimate" value={`${formatDecimal(Number(database.storageUsageMb ?? 0))} MB`} detail="Current footprint across keys" />
            <HeroMetric label="P95 latency" value={formatLatency(Number(database.p95LatencyMs ?? 0))} detail="Observed from recent command samples" />
            <HeroMetric label="Bandwidth" value={`${formatDecimal(Number(database.bandwidthUsageMb ?? 0))} MB`} detail="Approximate transfer this month" />
          </CardContent>
        </Card>
      </MotionSection>

      <StatusMessage status={database.status} />

      <div className="grid gap-6 xl:grid-cols-[1.14fr_0.86fr]">
        <MotionSection>
          <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10 pb-5">
              <CardTitle className="text-2xl">Connection surface</CardTitle>
              <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                Everything needed to wire Redis clients or REST requests into your app lives here, with full
                credentials revealed only when they are freshly issued.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 p-6">
              <div className="grid gap-4 lg:grid-cols-2">
                <ConnectionField
                  icon={Server}
                  label="Runtime access"
                  value={runtimeAccess}
                  detail="The Redis-compatible container stays on the private runtime network. JoStrix only exposes the connection surfaces configured for this host."
                />
                <ConnectionField
                  icon={Globe2}
                  label="REST endpoint"
                  value={database.connections.rest.url}
                  detail="Authenticated HTTP access for the supported command subset."
                  actionLabel="Copy URL"
                  onAction={() => void handleCopy('REST endpoint', database.connections.rest.url)}
                />
                <SecureValueField
                  label="Redis over TLS"
                  value={redissValue}
                  preview={redissPreview}
                  emptyValue="TLS Redis access is not enabled for this database yet."
                  detail="Preferred public Redis client endpoint. Hidden by default because it contains the runtime password."
                  onCopy={(value, label) => handleCopy(label, value)}
                />
                <SecureValueField
                  label="Private / dev Redis"
                  value={redisValue}
                  preview={redisPreview}
                  emptyValue="Plain TCP Redis is not enabled for this database."
                  detail="Only use this on trusted private networks or local development."
                  onCopy={(value, label) => handleCopy(label, value)}
                />
              </div>

              <div className="rounded-[30px] border border-white/10 bg-[#101925] p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Credential reveal</div>
                    <div className="mt-3 text-xl font-semibold text-white">Issue a fresh password and REST token only when you need them.</div>
                    <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
                      JoStrix treats secrets as one-time reveal values. Rotating credentials revokes the active
                      pair, issues a new set, and leaves an audit trail for the action.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    className="gap-2"
                    onClick={() => void handleRotateCredentials()}
                    disabled={rotating || database.status !== 'READY'}
                  >
                    {rotating ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                    Rotate credentials
                  </Button>
                </div>

                <PresenceSwap activeKey={revealedCredentials ? 'revealed' : 'hidden'} className="mt-5">
                  {revealedCredentials ? (
                    <div className="space-y-4">
                      <StatusBanner
                        tone="success"
                        title="Fresh credentials are ready"
                        description="These values are shown now so you can store them safely. Copy them before leaving this screen."
                      />

                      <div className="grid gap-4 lg:grid-cols-2">
                        <SecureValueField
                          label="Runtime password"
                          value={revealedCredentials.redisPassword}
                          emptyValue="Password unavailable"
                          tone="success"
                          onCopy={(value, label) => handleCopy(label, value)}
                        />
                        <SecureValueField
                          label="REST token"
                          value={revealedCredentials.restToken}
                          emptyValue="REST token unavailable"
                          tone="success"
                          onCopy={(value, label) => handleCopy(label, value)}
                        />
                        <SecureValueField
                          label="Redis over TLS"
                          value={revealedCredentials.redissConnectionString ?? null}
                          preview={maskConnectionString(revealedCredentials.redissConnectionString)}
                          emptyValue="TLS Redis access is not enabled for this database."
                          detail="Public TLS client connection string."
                          tone="success"
                          onCopy={(value, label) => handleCopy(label, value)}
                        />
                        <SecureValueField
                          label="Private / dev Redis"
                          value={revealedCredentials.redisConnectionString ?? null}
                          preview={maskConnectionString(revealedCredentials.redisConnectionString)}
                          emptyValue="Plain TCP Redis is not enabled for this database."
                          detail="Only use on trusted private networks or local development."
                          tone="success"
                          onCopy={(value, label) => handleCopy(label, value)}
                        />
                        <SecureValueField
                          label="cURL starter"
                          value={restCommandSnippet}
                          preview={maskCurlSnippet(restCommandSnippet)}
                          emptyValue="REST endpoint becomes active as soon as the runtime is ready"
                          tone="success"
                          onCopy={(value, label) => handleCopy(label, value)}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[26px] border border-white/10 bg-black/20 p-4">
                      <div className="text-sm font-medium text-white">No fresh secret set is currently revealed.</div>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        Use the rotate action when you are ready to move credentials into your app or local tooling.
                        The existing previews remain here for quick verification.
                      </p>
                    </div>
                  )}
                </PresenceSwap>
              </div>
            </CardContent>
          </Card>
        </MotionSection>

        <MotionSurface className="self-start xl:sticky xl:top-[6.5rem]">
          <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10">
              <CardTitle className="text-2xl">Live usage snapshot</CardTitle>
              <CardDescription className="mt-3 text-sm leading-7">
                Watch the first signals from this runtime as soon as traffic starts flowing through it.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <UsageMetric label="Commands" value={formatCompactNumber(Number(usage?.summary.commands ?? database.commandCountMonth ?? 0))} />
              <UsageMetric label="Bandwidth" value={`${formatDecimal(Number(usage?.summary.bandwidthMb ?? database.bandwidthUsageMb ?? 0))} MB`} />
              <UsageMetric label="Storage" value={`${formatDecimal(Number(usage?.summary.storageMb ?? database.storageUsageMb ?? 0))} MB`} />
              <UsageMetric label="P95 / P99" value={`${formatLatency(Number(usage?.summary.p95Ms ?? database.p95LatencyMs ?? 0))} / ${formatLatency(Number(usage?.summary.p99Ms ?? database.p99LatencyMs ?? 0))}`} />

              <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
                <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Runtime facts</div>
                <div className="mt-4 grid gap-3 text-sm text-slate-300">
                  <FactRow label="Project" value={database.project?.name ?? 'Unknown project'} />
                  <FactRow label="Region" value={database.regionName ?? database.regionCode} />
                  <FactRow label="Engine" value={database.engine === 'VALKEY' ? 'Valkey-compatible' : 'Redis-compatible'} />
                  <FactRow label="Last health check" value={database.lastHealthCheckAt ? formatDateTime(database.lastHealthCheckAt) : 'Not run yet'} />
                  <FactRow label="Created" value={formatDateTime(database.createdAt)} />
                </div>
              </div>
            </CardContent>
          </Card>
        </MotionSurface>
      </div>

      <MotionSection>
        {usageQuery.isLoading ? (
          <PanelSkeleton lines={5} />
        ) : usage?.points?.length ? (
          <UsageChart
            title="Command activity"
            description="Hourly command volume captured for this runtime"
            data={usage.points}
          />
        ) : (
          <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
            <CardContent className="grid gap-4 p-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
              <div>
                <Badge tone="neutral" className="rounded-full px-3 py-1.5">
                  Usage timeline
                </Badge>
                <div className="mt-4 text-3xl font-semibold text-white">The chart activates when the first commands arrive.</div>
                <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
                  Send a request from the REST playground below or connect a Redis client. JoStrix will populate
                  hourly command counts, storage estimates, and latency summaries as soon as metering data lands.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <UsageMetric label="Commands" value={formatCompactNumber(Number(database.commandCountMonth ?? 0))} />
                <UsageMetric label="Storage" value={`${formatDecimal(Number(database.storageUsageMb ?? 0))} MB`} />
                <UsageMetric label="P95 latency" value={formatLatency(Number(database.p95LatencyMs ?? 0))} />
              </div>
            </CardContent>
          </Card>
        )}
      </MotionSection>

      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <MotionSection>
          <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10">
              <CardTitle className="text-2xl">Recent activity</CardTitle>
              <CardDescription className="mt-3 text-sm leading-7">
                Provisioning and maintenance actions appear here so you can verify the recent lifecycle of this runtime.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-6">
              {database.recentTasks?.length ? (
                database.recentTasks.map((task) => (
                  <div key={task.id} className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-sm font-medium text-white">{humanizeTaskType(task.type)}</div>
                          <TaskStatusBadge status={task.status} />
                        </div>
                        <div className="mt-2 text-sm leading-6 text-slate-400">
                          Created {formatDateTime(task.createdAt)}
                          {task.finishedAt ? ` • finished ${formatDateTime(task.finishedAt)}` : null}
                        </div>
                      </div>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
                        <Activity className="h-4 w-4" />
                      </div>
                    </div>
                    {task.errorMessage ? (
                      <div className="mt-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm leading-6 text-rose-100">
                        {task.errorMessage}
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4 text-sm leading-7 text-slate-400">
                  This database does not have recorded provisioning or maintenance events yet.
                </div>
              )}
            </CardContent>
          </Card>
        </MotionSection>

        <RunCommandPanel databaseId={params.databaseId} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.92fr]">
        <MotionSection>
          <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10">
              <CardTitle className="text-2xl">Settings and posture</CardTitle>
              <CardDescription className="mt-3 text-sm leading-7">
                Real configuration facts for this runtime, including where it lives and how access is enforced.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 p-6 lg:grid-cols-2">
              <FactCard
                icon={MapPinned}
                label="Region"
                value={database.regionName ?? database.regionCode}
                detail="Current launch region"
              />
              <FactCard
                icon={Server}
                label="Engine"
                value={database.engine === 'VALKEY' ? 'Valkey-compatible' : 'Redis-compatible'}
                detail="Protocol surface exposed to clients"
              />
              <FactCard
                icon={ShieldCheck}
                label="Access posture"
                value={database.connections.rediss ? 'TLS + REST' : database.connections.redis ? 'Private TCP + REST' : 'REST only'}
                detail="TLS is the preferred public Redis surface. Plain TCP stays optional and private/dev only."
              />
              <FactCard
                icon={Clock3}
                label="Lifecycle status"
                value={database.status.toLowerCase()}
                detail={`Created ${formatDate(database.createdAt)}`}
              />
            </CardContent>
          </Card>
        </MotionSection>

        <MotionSection>
          <Card className="overflow-hidden border-rose-400/20 bg-rose-400/5">
            <CardHeader className="border-b border-rose-400/10">
              <CardTitle className="text-2xl">Danger zone</CardTitle>
              <CardDescription className="mt-3 text-sm leading-7">
                Deleting this database queues a teardown task and removes it from the active runtime inventory.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 p-6">
              <div className="rounded-[26px] border border-rose-400/20 bg-black/20 p-4 text-sm leading-7 text-rose-100">
                Type <span className="font-mono text-white">{database.name}</span> to confirm deletion. This action
                revokes the runtime after the queued infrastructure task finishes.
              </div>

              <form className="space-y-4" onSubmit={(event) => void handleDelete(event)}>
                <label className="space-y-2 text-sm text-slate-200">
                  <span>Confirm database name</span>
                  <Input
                    value={deleteConfirmValue}
                    onChange={(event) => setDeleteConfirmValue(event.target.value)}
                    placeholder={database.name}
                    className="h-12 rounded-2xl border-rose-400/20 bg-rose-400/5"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link href="/app/databases">
                    <Button variant="secondary">Back to databases</Button>
                  </Link>
                  <Button type="submit" variant="danger" className="gap-2" disabled={!canDelete || deleting}>
                    {deleting ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    {deleting ? 'Queueing deletion' : 'Delete database'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </MotionSection>
      </div>
    </MotionPage>
  );
}

function StatusMessage({ status }: { status: string }) {
  if (status === 'READY') {
    return (
      <StatusBanner
        tone="success"
        title="Runtime is ready for traffic"
        description="The private runtime is healthy. Use the REST endpoint and issued tokens to send commands and review usage as requests begin."
      />
    );
  }

  if (status === 'FAILED') {
    return (
      <StatusBanner
        tone="danger"
        title="Provisioning needs attention"
        description="The database did not finish provisioning successfully. Review recent activity below before retrying credentials or sending traffic."
      />
    );
  }

  if (status === 'DELETING') {
    return (
      <StatusBanner
        tone="warning"
        title="Deletion is already in progress"
        description="JoStrix has queued the teardown task. The database will disappear from the active list once that task completes."
      />
    );
  }

  return (
      <StatusBanner
        tone="info"
        title="Provisioning is underway"
        description="JoStrix has accepted the request and is assigning the private runtime. REST access and health checks become fully usable once the database reports ready."
      />
  );
}

function HeroMetric({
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

function ConnectionField({
  icon: Icon,
  label,
  value,
  detail,
  actionLabel,
  onAction,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  detail: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
            <div className="mt-2 break-all font-mono text-sm leading-6 text-slate-100">{value}</div>
            <div className="mt-2 text-sm leading-6 text-slate-400">{detail}</div>
          </div>
        </div>
        {actionLabel && onAction ? (
          <Button variant="secondary" size="sm" className="shrink-0 gap-2" onClick={onAction}>
            <Copy className="h-4 w-4" />
            {actionLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function UsageMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[26px] border border-white/10 bg-[#101925] p-4">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-3 text-xl font-semibold text-white">{value}</div>
    </div>
  );
}

function FactCard({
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
    <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
          <div className="mt-2 text-sm font-medium text-white">{value}</div>
          <div className="mt-1 text-sm leading-6 text-slate-400">{detail}</div>
        </div>
      </div>
    </div>
  );
}

function FactRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/6 pb-3 last:border-b-0 last:pb-0">
      <div className="text-slate-500">{label}</div>
      <div className="text-right text-white">{value}</div>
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

function TaskStatusBadge({ status }: { status: string }) {
  const tone =
    status === 'SUCCEEDED'
      ? 'success'
      : status === 'FAILED'
        ? 'danger'
        : status === 'RUNNING'
          ? 'warning'
          : 'neutral';

  return (
    <Badge tone={tone} className="rounded-full px-3 py-1.5 uppercase tracking-[0.18em]">
      {status.toLowerCase()}
    </Badge>
  );
}

function humanizeTaskType(type: string) {
  return type
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
