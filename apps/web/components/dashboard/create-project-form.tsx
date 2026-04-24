'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { defaultLaunchRegion, planCatalog, type PlanKey } from '@jostrix/config';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, cn } from '@jostrix/ui';
import { ArrowRight, Check, Copy, KeyRound, Server, Zap } from 'lucide-react';
import { MotionSurface } from '@/components/dashboard/motion';
import { apiRequest } from '@/lib/api';
import {
  deriveDefaultDatabaseName,
  type ProjectBootstrapState,
  writeProjectBootstrapState,
} from '@/lib/project-bootstrap';
import type { ApiKeySummary, ProjectSummary } from '@/lib/queries';
import { copyTextToClipboard, formatCompactNumber } from '@/lib/utils';
import { toast } from 'sonner';

type LaunchPlan = Exclude<PlanKey, 'enterprise'>;

interface CreateProjectResponse {
  project: ProjectSummary;
}

interface CreateDatabaseResponse {
  database: {
    id: string;
    name: string;
    status: string;
  };
  credentials: {
    redisPassword: string;
    restToken: string;
    connectionString: string;
    redissConnectionString?: string | null;
    redisConnectionString?: string | null;
    restUrl: string;
  };
}

interface CreateApiKeyResponse {
  apiKey: ApiKeySummary;
  secret: string;
}

const projectScopes = ['projects:read', 'databases:read', 'databases:write', 'usage:read'] as const;

const planOptions = [
  planCatalog.free,
  planCatalog.usage,
  planCatalog.fixed,
] as const;

const regionOptions = [
  {
    code: defaultLaunchRegion.code,
    label: defaultLaunchRegion.name,
    detail: 'Contabo EU launch region for the MVP',
  },
] as const;

export function CreateProjectForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [databaseName, setDatabaseName] = useState('redis');
  const [databaseNameTouched, setDatabaseNameTouched] = useState(false);
  const [planKey, setPlanKey] = useState<LaunchPlan>('usage');
  const [regionCode, setRegionCode] = useState<(typeof regionOptions)[number]['code']>(defaultLaunchRegion.code);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (databaseNameTouched) {
      return;
    }

    setDatabaseName(deriveDefaultDatabaseName(name));
  }, [databaseNameTouched, name]);

  const selectedPlan = planCatalog[planKey];
  const selectedRegion = regionOptions.find((option) => option.code === regionCode) ?? regionOptions[0];
  const trimmedName = name.trim();
  const trimmedDatabaseName = databaseName.trim() || deriveDefaultDatabaseName(trimmedName);
  const launchDescription = `${selectedPlan.name} profile · ${selectedRegion.label} · Redis`;
  const canSubmit = trimmedName.length >= 2 && trimmedDatabaseName.length >= 2 && !submitting;

  const summaryItems = useMemo(
    () => [
      { label: 'Project', value: trimmedName || 'Your app name' },
      { label: 'Runtime', value: 'Redis-compatible' },
      { label: 'Pricing', value: selectedPlan.name },
      { label: 'Region', value: selectedRegion.label },
    ],
    [selectedPlan.name, selectedRegion.label, trimmedName],
  );

  async function handleCopy(value: string, label: string) {
    try {
      await copyTextToClipboard(value);
      toast.success(`${label} copied`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to copy value');
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!canSubmit) {
      toast.error('Add a project name and Redis database name to continue.');
      return;
    }

    setSubmitting(true);

    let createdProject: ProjectSummary | null = null;

    try {
      const projectResult = await apiRequest<CreateProjectResponse>('/projects', {
        method: 'POST',
        body: JSON.stringify({
          name: trimmedName,
          description: launchDescription,
        }),
      });

      createdProject = projectResult.project;

      const [databaseResult, apiKeyResult] = await Promise.allSettled([
        apiRequest<CreateDatabaseResponse>('/databases', {
          method: 'POST',
          body: JSON.stringify({
            projectId: createdProject.id,
            name: trimmedDatabaseName,
            regionCode,
            engine: 'REDIS',
          }),
        }),
        apiRequest<CreateApiKeyResponse>('/api-keys', {
          method: 'POST',
          body: JSON.stringify({
            name: `${trimmedName} default key`,
            scopes: [...projectScopes],
          }),
        }),
      ]);

      const bootstrapState: ProjectBootstrapState = {
        projectId: createdProject.id,
        projectName: createdProject.name,
        createdAt: new Date().toISOString(),
        launchProfile: {
          planKey,
          planLabel: selectedPlan.name,
          regionCode,
          regionLabel: selectedRegion.label,
          engineLabel: 'Redis-compatible',
        },
      };

      if (databaseResult.status === 'fulfilled') {
        bootstrapState.database = {
          id: databaseResult.value.database.id,
          name: databaseResult.value.database.name,
          status: databaseResult.value.database.status,
          connectionString: databaseResult.value.credentials.connectionString,
          redissConnectionString: databaseResult.value.credentials.redissConnectionString ?? null,
          redisConnectionString: databaseResult.value.credentials.redisConnectionString ?? null,
          restUrl: databaseResult.value.credentials.restUrl,
          redisPassword: databaseResult.value.credentials.redisPassword,
          restToken: databaseResult.value.credentials.restToken,
        };
      }

      if (apiKeyResult.status === 'fulfilled') {
        bootstrapState.apiKey = {
          id: apiKeyResult.value.apiKey.id,
          name: apiKeyResult.value.apiKey.name,
          prefix: apiKeyResult.value.apiKey.prefix,
          secret: apiKeyResult.value.secret,
        };
      }

      writeProjectBootstrapState(createdProject.id, bootstrapState);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['databases'] }),
        queryClient.invalidateQueries({ queryKey: ['api-keys'] }),
      ]);

      if (databaseResult.status === 'fulfilled' && apiKeyResult.status === 'fulfilled') {
        toast.success('Project created. Your project access details are ready.');
      } else if (databaseResult.status === 'fulfilled') {
        toast.error('Project created. Redis is ready, but the default API key could not be issued.');
      } else if (apiKeyResult.status === 'fulfilled') {
        toast.error('Project created. Your access key is ready, but Redis setup needs one more try.');
      } else {
        toast.error('Project created, but setup was only partially completed.');
      }

      router.push(`/app/projects/${createdProject.id}`);
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to create project';

      if (createdProject) {
        toast.error(`${message}. The project was created, so we opened it for you to finish setup.`);
        router.push(`/app/projects/${createdProject.id}`);
        router.refresh();
      } else {
        toast.error(message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (compact) {
    return (
      <MotionSurface>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardContent className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-3">
              <Badge tone="info" className="rounded-full px-3 py-1.5">
                Start with a project
              </Badge>
              <div>
                <div className="text-2xl font-semibold text-white">Create a Redis project, then connect from one page.</div>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-400">
                  Give the project a name, pick the pricing profile you want, and JoStrix will issue the first
                  database and access key for you.
                </p>
              </div>
            </div>
            <Link href="/app/projects#create-project">
              <Button className="gap-2">
                New project
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </MotionSurface>
    );
  }

  return (
    <MotionSurface id="create-project">
      <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
        <CardHeader className="border-b border-white/10 pb-5">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <Badge tone="info" className="rounded-full px-4 py-2">
                New Redis project
              </Badge>
              <CardTitle className="mt-4 text-3xl">Start with one clear setup flow.</CardTitle>
              <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                Create the project, launch the first Redis database, and issue the first access key together so
                the next screen can focus on connection details instead of more setup.
              </CardDescription>
            </div>
            <div className="rounded-[24px] border border-white/10 bg-[#101925] px-4 py-3 text-sm text-slate-300">
              Billing stays editable later. The selection here just sets the launch profile.
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid gap-6 p-6 xl:grid-cols-[1.14fr_0.86fr]">
          <form className="space-y-6" onSubmit={(event) => void handleSubmit(event)}>
            <section className="rounded-[28px] border border-white/10 bg-[#101925] p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
                  <Server className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-lg font-semibold text-white">1. Project</div>
                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    Start with the product or service name your team will recognize immediately.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
                <label className="space-y-2 text-sm text-slate-300">
                  <span>Project name</span>
                  <Input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Checkout API"
                    className="h-12 rounded-2xl bg-[#0c141d]"
                  />
                </label>

                <label className="space-y-2 text-sm text-slate-300">
                  <span>Redis database name</span>
                  <Input
                    value={databaseName}
                    onChange={(event) => {
                      setDatabaseNameTouched(true);
                      setDatabaseName(event.target.value);
                    }}
                    placeholder="checkout-api-redis"
                    className="h-12 rounded-2xl bg-[#0c141d]"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-[28px] border border-white/10 bg-[#101925] p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-lg font-semibold text-white">2. Pricing</div>
                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    Pick the pricing profile that best matches how you expect this Redis project to grow.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 lg:grid-cols-3">
                {planOptions.map((plan) => {
                  const active = planKey === plan.key;

                  return (
                    <button
                      key={plan.key}
                      type="button"
                      onClick={() => setPlanKey(plan.key as LaunchPlan)}
                      className={cn(
                        'rounded-[28px] border p-5 text-left transition',
                        active
                          ? 'border-white/16 bg-[#0c141d] text-white'
                          : 'border-white/10 bg-[#0c141d]/65 text-slate-300 hover:border-white/14',
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-lg font-semibold">{plan.name}</div>
                          <div className="mt-1 text-sm leading-6 text-slate-400">{plan.tagline}</div>
                        </div>
                        {active ? (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.08]">
                            <Check className="h-4 w-4" />
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-5 space-y-2 text-sm text-slate-400">
                        <div>{formatCompactNumber(plan.monthlyCommands)} commands / month</div>
                        <div>{plan.storageMb} MB included storage</div>
                        <div>{plan.maxDatabases} databases max</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-[28px] border border-white/10 bg-[#101925] p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-lg font-semibold text-white">3. Specs</div>
                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    Keep the launch simple: Redis-compatible runtime, REST access, and one starting region.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                {regionOptions.map((region) => (
                  <button
                    key={region.code}
                    type="button"
                    onClick={() => setRegionCode(region.code)}
                    className={cn(
                      'rounded-[28px] border p-5 text-left transition',
                      regionCode === region.code
                        ? 'border-white/16 bg-[#0c141d] text-white'
                        : 'border-white/10 bg-[#0c141d]/65 text-slate-300',
                    )}
                  >
                    <div className="text-lg font-semibold">{region.label}</div>
                    <div className="mt-2 text-sm leading-6 text-slate-400">{region.detail}</div>
                  </button>
                ))}

                <div className="rounded-[28px] border border-white/10 bg-[#0c141d] p-5">
                  <div className="text-lg font-semibold text-white">Runtime</div>
                  <div className="mt-2 text-sm leading-6 text-slate-400">
                    Redis-compatible runtime with REST access and private container networking from day one.
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <RuntimeBadge label="Private runtime" />
                    <RuntimeBadge label="REST access" />
                  </div>
                </div>
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" className="gap-2" disabled={!canSubmit}>
                {submitting ? 'Creating project...' : 'Create project'}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <span className="text-sm text-slate-500">JoStrix will open the project with the first credentials ready.</span>
            </div>
          </form>

          <div className="space-y-4">
            <Card className="border-white/10 bg-[#101925]">
              <CardHeader>
                <CardTitle className="text-xl">Launch summary</CardTitle>
                <CardDescription>What the next screen will hand back to you immediately.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                {summaryItems.map((item) => (
                  <div key={item.label} className="rounded-[22px] border border-white/10 bg-[#0c141d] px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{item.label}</div>
                    <div className="mt-2 text-sm font-medium text-white">{item.value}</div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-[#101925]">
              <CardHeader>
                <CardTitle className="text-xl">You will receive</CardTitle>
                <CardDescription>Everything needed to connect without hunting through multiple pages.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                {[
                  'API key',
                  'Secret key',
                  'REST endpoint',
                  'Runtime password',
                  'REST token',
                ].map((item) => (
                  <div key={item} className="rounded-[22px] border border-white/10 bg-[#0c141d] px-4 py-3 text-sm text-slate-300">
                    {item}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-[#101925]">
              <CardHeader>
                <CardTitle className="text-xl">Security note</CardTitle>
                <CardDescription>JoStrix only reveals secrets once in the browser that created them.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-0 text-sm leading-7 text-slate-400">
                <p>
                  If you close the setup surface, you can still view the project and issue a fresh key later, but
                  the original secret itself is not re-shown.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  className="gap-2"
                  onClick={() => void handleCopy(projectScopes.join(', '), 'Default API scopes')}
                >
                  <Copy className="h-4 w-4" />
                  Copy default API scopes
                </Button>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </MotionSurface>
  );
}

function RuntimeBadge({ label }: { label: string }) {
  return (
    <div className="rounded-[18px] border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-200">
      {label}
    </div>
  );
}
