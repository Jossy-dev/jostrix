'use client';

import type { ComponentType } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { defaultLaunchRegion } from '@jostrix/config';
import { ArrowRight, Copy, Database, RadioTower, RefreshCw, Server, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';
import { MotionPage, MotionSection, MotionSurface } from '@/components/dashboard/motion';
import { SecureValueField } from '@/components/dashboard/secure-value-field';
import { apiRequest } from '@/lib/api';
import {
  clearProjectBootstrapState,
  readProjectBootstrapState,
  type ProjectBootstrapState,
  writeProjectBootstrapState,
} from '@/lib/project-bootstrap';
import { useDatabases, useProjects } from '@/lib/queries';
import { copyTextToClipboard, formatDateTime } from '@/lib/utils';
import { toast } from 'sonner';

interface DatabaseDetailResponse {
  database: {
    id: string;
    name: string;
    status: string;
    host?: string | null;
    port?: number | null;
    restUrl: string;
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
    tokenPreview?: string | null;
    redisPasswordPreview?: string | null;
    recentTasks: {
      id: string;
      type: string;
      status: string;
      createdAt: string;
      finishedAt?: string | null;
      errorMessage?: string | null;
    }[];
  };
}

function maskConnectionString(value?: string | null) {
  if (!value) {
    return null;
  }

  return value.replace(/:(?!.*:)[^@]+@/, ':••••••••@');
}

interface CreateApiKeyResponse {
  apiKey: {
    id: string;
    name: string;
    prefix: string;
  };
  secret: string;
}

const projectScopes = ['projects:read', 'databases:read', 'databases:write', 'usage:read'];

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const queryClient = useQueryClient();
  const [bootstrapState, setBootstrapState] = useState<ProjectBootstrapState | null>(null);
  const [issuingKey, setIssuingKey] = useState(false);
  const { data: projects } = useProjects();
  const { data: databases } = useDatabases();

  const project = projects?.items.find((item) => item.id === params.projectId);
  const relatedDatabases = useMemo(
    () => (databases?.items ?? []).filter((item) => item.projectId === params.projectId),
    [databases?.items, params.projectId],
  );
  const primaryDatabase = relatedDatabases[0];

  const databaseDetailQuery = useQuery({
    queryKey: ['project-database-detail', primaryDatabase?.id],
    queryFn: () => apiRequest<DatabaseDetailResponse>(`/databases/${primaryDatabase?.id}`),
    enabled: Boolean(primaryDatabase?.id),
  });

  useEffect(() => {
    setBootstrapState(readProjectBootstrapState(params.projectId));
  }, [params.projectId]);

  async function handleCopy(value: string, label: string) {
    try {
      await copyTextToClipboard(value);
      toast.success(`${label} copied`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to copy value');
    }
  }

  async function handleIssueKey() {
    if (!project) {
      return;
    }

    setIssuingKey(true);

    try {
      const result = await apiRequest<CreateApiKeyResponse>('/api-keys', {
        method: 'POST',
        body: JSON.stringify({
          name: `${project.name} default key`,
          scopes: projectScopes,
        }),
      });

      const nextState: ProjectBootstrapState = {
        projectId: project.id,
        projectName: project.name,
        createdAt: bootstrapState?.createdAt ?? new Date().toISOString(),
        launchProfile:
          bootstrapState?.launchProfile ?? {
            planKey: 'usage',
            planLabel: 'Usage-Based',
            regionCode: primaryDatabase?.regionCode ?? defaultLaunchRegion.code,
            regionLabel: primaryDatabase?.regionName ?? defaultLaunchRegion.name,
            engineLabel: 'Redis-compatible',
          },
        ...(bootstrapState?.database ? { database: bootstrapState.database } : {}),
        apiKey: {
          id: result.apiKey.id,
          name: result.apiKey.name,
          prefix: result.apiKey.prefix,
          secret: result.secret,
        },
      };

      writeProjectBootstrapState(project.id, nextState);
      setBootstrapState(nextState);
      await queryClient.invalidateQueries({ queryKey: ['api-keys'] });
      toast.success('Fresh project key created. The secret is shown once here.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to create API key');
    } finally {
      setIssuingKey(false);
    }
  }

  if (!project && projects) {
    return (
      <MotionPage>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardHeader>
            <CardTitle>Project not found</CardTitle>
            <CardDescription>The selected project is no longer available in this workspace.</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Link href="/app/projects">
              <Button>Back to projects</Button>
            </Link>
          </CardContent>
        </Card>
      </MotionPage>
    );
  }

  const databaseDetail = databaseDetailQuery.data?.database;
  const projectStatus = primaryDatabase?.status ?? 'PENDING';
  const redissValue = bootstrapState?.database?.redissConnectionString ?? null;
  const redissPreview =
    databaseDetail?.connections.rediss?.connectionStringPreview ?? maskConnectionString(redissValue);
  const redisValue = bootstrapState?.database?.redisConnectionString ?? null;
  const redisPreview =
    databaseDetail?.connections.redis?.connectionStringPreview ?? maskConnectionString(redisValue);
  const runtimeCompatibility =
    redissPreview ??
    redisPreview ??
    databaseDetail?.connections.preferredConnectionStringPreview ??
    primaryDatabase?.connectionStringPreview ??
    'Internal runtime only. JoStrix keeps the Redis-compatible engine private and exposes REST access publicly.';
  const runtimeAccess = redissPreview
    ? 'TLS endpoint + REST'
    : redisPreview
      ? 'Private TCP + REST'
      : 'Internal runtime + REST';
  const restEndpoint =
    databaseDetail?.connections.rest.url ??
    databaseDetail?.restUrl ??
    bootstrapState?.database?.restUrl ??
    (primaryDatabase
      ? `/api/rest/${primaryDatabase.id}`
      : 'REST endpoint appears after the first database is created.');
  const apiKeyValue = bootstrapState?.apiKey?.prefix ?? null;
  const apiKeyPreview = bootstrapState?.apiKey?.prefix ? `${bootstrapState.apiKey.prefix}••••` : null;
  const secretValue = bootstrapState?.apiKey?.secret ?? null;
  const redisPasswordValue = bootstrapState?.database?.redisPassword ?? null;
  const restTokenValue = bootstrapState?.database?.restToken ?? null;
  const recentActivity = databaseDetail?.recentTasks ?? [];

  return (
    <MotionPage>
      <MotionSection>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardHeader className="border-b border-white/10 pb-5">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <Badge tone="info" className="rounded-full px-4 py-2">
                  Redis project
                </Badge>
                <CardTitle className="mt-4 text-3xl">{project?.name ?? 'Project'}</CardTitle>
                <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                  {project?.description ?? 'Use this page to copy the connection details and keys for your project.'}
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <StatusPill label="Status" value={projectStatus} />
                <StatusPill label="Runtime" value="Redis" />
                <StatusPill
                  label="Region"
                  value={primaryDatabase?.regionName ?? bootstrapState?.launchProfile.regionLabel ?? defaultLaunchRegion.name}
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-wrap gap-3 p-6">
            <Link href={primaryDatabase ? `/app/databases/${primaryDatabase.id}` : '/app/databases'}>
              <Button className="gap-2">
                Open database
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button variant="secondary" className="gap-2" onClick={() => void handleIssueKey()} disabled={issuingKey || !project}>
              {issuingKey ? 'Creating key...' : 'Create fresh key'}
              <RefreshCw className="h-4 w-4" />
            </Button>
            {bootstrapState ? (
              <Button
                variant="secondary"
                className="gap-2"
                onClick={() => {
                  clearProjectBootstrapState(params.projectId);
                  setBootstrapState(null);
                  toast.success('Secrets cleared from this browser.');
                }}
              >
                <ShieldCheck className="h-4 w-4" />
                Clear browser secrets
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </MotionSection>

      <div className="grid gap-4 xl:grid-cols-[1.12fr_0.88fr]">
        <MotionSurface>
          <Card className="h-full overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10 pb-5">
              <CardTitle className="text-2xl">Connect to this project</CardTitle>
              <CardDescription>Everything your app needs to reach the REST gateway and manage the private runtime lives here.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <ConnectionBlock
                icon={Server}
                label="Runtime access"
                value={runtimeAccess}
                detail="JoStrix keeps the runtime on a private network and exposes only the connection surfaces configured for this host."
              />
              <ConnectionBlock
                icon={RadioTower}
                label="REST endpoint"
                value={restEndpoint}
                detail="Issue safe Redis commands over HTTPS from your own backend or tooling."
                copyValue={databaseDetail?.restUrl ?? (primaryDatabase ? restEndpoint : undefined)}
                onCopy={handleCopy}
              />
              <SecureValueField
                label="Redis over TLS"
                value={redissValue}
                preview={redissPreview}
                emptyValue="TLS Redis access is not enabled for this database yet."
                detail="Preferred public Redis client endpoint. Hidden by default because it contains the runtime password."
                onCopy={handleCopy}
              />
              <SecureValueField
                label="Private / dev Redis"
                value={redisValue}
                preview={redisPreview}
                emptyValue="Plain TCP Redis is not enabled for this database."
                detail="Only use this on trusted private networks or local development."
                onCopy={handleCopy}
              />
              <ConnectionBlock
                icon={Database}
                label="Preferred preview"
                value={runtimeCompatibility}
                detail="JoStrix prefers TLS when available, then falls back to private/dev TCP."
              />
            </CardContent>
          </Card>
        </MotionSurface>

        <MotionSurface>
          <Card className="h-full overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10 pb-5">
              <CardTitle className="text-2xl">Keys and secrets</CardTitle>
              <CardDescription>JoStrix reveals fresh secrets once. Keep what you need, then clear them from the browser.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <SecureValueField
                label="API key"
                value={apiKeyValue}
                preview={apiKeyPreview ?? undefined}
                emptyValue="Issue a project key to connect securely."
                onCopy={handleCopy}
              />
              <SecureValueField
                label="Secret key"
                value={secretValue}
                preview={secretValue ? undefined : null}
                emptyValue="Secret keys are only shown once in the browser that created them."
                onCopy={handleCopy}
              />
              <SecureValueField
                label="Runtime password"
                value={redisPasswordValue}
                preview={databaseDetail?.redisPasswordPreview ?? undefined}
                emptyValue="A fresh runtime password is shown immediately after setup or rotation."
                onCopy={handleCopy}
              />
              <SecureValueField
                label="REST token"
                value={restTokenValue}
                preview={databaseDetail?.tokenPreview ?? undefined}
                emptyValue="A fresh REST token is shown immediately after setup or rotation."
                onCopy={handleCopy}
              />
            </CardContent>
          </Card>
        </MotionSurface>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.88fr_1.12fr]">
        <MotionSurface>
          <Card className="h-full overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10 pb-5">
              <CardTitle className="text-2xl">Project snapshot</CardTitle>
              <CardDescription>A compact view of what was selected and what JoStrix has already provisioned.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-6">
              <SnapshotRow label="Launch profile" value={bootstrapState?.launchProfile.planLabel ?? 'Project plan not stored in this browser'} />
              <SnapshotRow label="Database" value={primaryDatabase?.name ?? bootstrapState?.database?.name ?? 'First Redis database pending'} />
              <SnapshotRow label="Runtime" value={bootstrapState?.launchProfile.engineLabel ?? 'Redis-compatible'} />
              <SnapshotRow
                label="Region"
                value={primaryDatabase?.regionName ?? bootstrapState?.launchProfile.regionLabel ?? defaultLaunchRegion.name}
              />
              <SnapshotRow label="Created" value={project?.createdAt ? formatDateTime(project.createdAt) : 'Just now'} />
            </CardContent>
          </Card>
        </MotionSurface>

        <MotionSurface>
          <Card className="h-full overflow-hidden border-white/10 bg-[#0c141d]">
            <CardHeader className="border-b border-white/10 pb-5">
              <CardTitle className="text-2xl">Recent activity</CardTitle>
              <CardDescription>JoStrix will keep the latest provisioning and connection events visible here.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-6">
              {recentActivity.length ? (
                recentActivity.map((item) => (
                  <div key={item.id} className="rounded-[24px] border border-white/10 bg-[#101925] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-medium text-white">{item.type.replace(/_/g, ' ')}</div>
                      <Badge tone={item.status === 'FAILED' ? 'danger' : item.status === 'SUCCEEDED' ? 'success' : 'neutral'}>
                        {item.status}
                      </Badge>
                    </div>
                    <div className="mt-2 text-sm text-slate-400">{formatDateTime(item.createdAt)}</div>
                    {item.errorMessage ? (
                      <div className="mt-2 text-sm text-rose-300">{item.errorMessage}</div>
                    ) : null}
                  </div>
                ))
              ) : (
                <div className="rounded-[24px] border border-white/10 bg-[#101925] p-5 text-sm leading-7 text-slate-400">
                  Activity will fill in here as provisioning tasks, key rotation, and runtime events begin to happen.
                </div>
              )}
            </CardContent>
          </Card>
        </MotionSurface>
      </div>
    </MotionPage>
  );
}

function StatusPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-[#101925] px-4 py-3">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm font-medium text-white">{value}</div>
    </div>
  );
}

function ConnectionBlock({
  icon: Icon,
  label,
  value,
  detail,
  copyValue,
  onCopy,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  detail: string;
  copyValue?: string | undefined;
  onCopy?: (value: string, label: string) => Promise<void>;
}) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
              <div className="mt-2 break-all font-mono text-sm leading-6 text-slate-100">{value}</div>
            </div>
            {copyValue && onCopy ? (
              <Button variant="secondary" size="sm" className="gap-2" onClick={() => void onCopy(copyValue, label)}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
            ) : null}
          </div>
          <div className="mt-3 text-sm leading-6 text-slate-400">{detail}</div>
        </div>
      </div>
    </div>
  );
}

function SnapshotRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-[#101925] px-4 py-3">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm text-white">{value}</div>
    </div>
  );
}
