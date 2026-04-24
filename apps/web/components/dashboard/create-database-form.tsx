'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { defaultLaunchRegion } from '@jostrix/config';
import { ArrowRight, ChevronRight, MapPinned, Server } from 'lucide-react';
import { Badge, Button, Card, CardContent, Input, cn } from '@jostrix/ui';
import { MotionSection, MotionSurface, PresenceSwap } from '@/components/dashboard/motion';
import { SecureValueField } from '@/components/dashboard/secure-value-field';
import { StatusBanner } from '@/components/dashboard/state-patterns';
import { apiRequest } from '@/lib/api';
import { copyTextToClipboard } from '@/lib/utils';
import { toast } from 'sonner';

interface Project {
  id: string;
  name: string;
}

type EngineOption = 'REDIS' | 'VALKEY';

const launchSteps = [
  { id: 'basics', label: 'Basics' },
  { id: 'runtime', label: 'Runtime' },
  { id: 'review', label: 'Review' },
] as const;

const regionOptions = [
  {
    code: defaultLaunchRegion.code,
    label: defaultLaunchRegion.name,
    detail: 'Contabo EU launch region for the MVP',
    latency: 'Best for EU-first products',
  },
] as const;

const engineOptions = [
  {
    value: 'VALKEY' as const,
    label: 'Valkey-compatible',
    detail: 'Default engine for the MVP',
  },
  {
    value: 'REDIS' as const,
    label: 'Redis-compatible',
    detail: 'Familiar naming for existing client workflows',
  },
] as const;

interface CreatedDatabaseResponse {
  database: {
    id: string;
    name: string;
    status: string;
    regionName?: string;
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

export function CreateDatabaseForm({
  projects,
  compact = false,
}: {
  projects: Project[];
  compact?: boolean;
}) {
  const queryClient = useQueryClient();
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const [name, setName] = useState('session-cache');
  const [regionCode, setRegionCode] = useState<(typeof regionOptions)[number]['code']>(defaultLaunchRegion.code);
  const [engine, setEngine] = useState<EngineOption>('VALKEY');
  const [step, setStep] = useState<(typeof launchSteps)[number]['id']>('basics');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedDatabaseResponse | null>(null);

  const selectedProject = projects.find((project) => project.id === projectId) ?? projects[0];
  const selectedRegion = regionOptions.find((option) => option.code === regionCode) ?? regionOptions[0];
  const selectedEngine = engineOptions.find((option) => option.value === engine) ?? engineOptions[0];
  const normalizedName = name.trim() || 'session-cache';
  const slugPreview = normalizedName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'session-cache';

  const canContinueBasics = Boolean(projectId) && normalizedName.length >= 2;

  const secureConnectionCards = useMemo(() => {
    if (!created) {
      return [];
    }

    return [
      created.credentials.redissConnectionString
        ? {
            label: 'Redis over TLS',
            value: created.credentials.redissConnectionString,
            preview: created.credentials.redissConnectionString.replace(/:(?!.*:)[^@]+@/, ':••••••••@'),
            detail: 'Use this for public Redis client access with TLS.',
          }
        : null,
      created.credentials.redisConnectionString
        ? {
            label: 'Private / dev Redis',
            value: created.credentials.redisConnectionString,
            preview: created.credentials.redisConnectionString.replace(/:(?!.*:)[^@]+@/, ':••••••••@'),
            detail: 'Only use this on trusted private networks or local development.',
          }
        : null,
      {
        label: 'Redis password',
        value: created.credentials.redisPassword,
        detail: 'Shown once. Needed for direct Redis client connections.',
      },
      {
        label: 'REST token',
        value: created.credentials.restToken,
        detail: 'Shown once. Use it as the Bearer token for REST commands.',
      },
    ].filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [created]);

  async function handleSubmit() {
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await apiRequest<CreatedDatabaseResponse>('/databases', {
        method: 'POST',
        body: JSON.stringify({
          projectId,
          name: normalizedName,
          regionCode,
          engine,
        }),
      });

      setCreated(result);
      toast.success('Database requested. Copy the credentials now.');
      await queryClient.invalidateQueries({ queryKey: ['databases'] });
      setStep('review');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to create database';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy(label: string, value: string) {
    try {
      await copyTextToClipboard(value);
      toast.success(`${label} copied`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to copy value');
    }
  }

  if (compact) {
    return (
      <MotionSurface>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardContent className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-3">
              <Badge tone="info" className="rounded-full px-3 py-1.5">
                Database launchpad
              </Badge>
              <div>
                <div className="text-2xl font-semibold text-white">Create a managed database with a guided flow.</div>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-400">
                  Pick a project, choose the runtime profile, and copy fresh access details the moment the
                  request is accepted.
                </p>
              </div>
            </div>
            <Link href="/app/databases#create-database">
              <Button className="gap-2">
                Open launchpad
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </MotionSurface>
    );
  }

  return (
    <MotionSection id="create-database">
      <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
        <CardContent className="p-6">
          <div className="mb-6 flex flex-wrap gap-2">
            {launchSteps.map((item, index) => {
              const isActive = item.id === step;
              const isComplete = launchSteps.findIndex((stepItem) => stepItem.id === step) > index;

              return (
                <div
                  key={item.id}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs uppercase tracking-[0.18em]',
                    isActive || isComplete
                      ? 'border-white/16 bg-white/[0.08] text-white'
                      : 'border-white/10 bg-white/[0.02] text-slate-500',
                  )}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current/15 text-[10px]">
                    {index + 1}
                  </span>
                  {item.label}
                </div>
              );
            })}
          </div>

          {errorMessage ? (
            <StatusBanner
              tone="danger"
              title="Database request could not be started"
              description={errorMessage}
              className="mb-6"
            />
          ) : null}

          {created ? (
            <div className="space-y-6">
              <StatusBanner
                tone="success"
                title={`${created.database.name} is queued for provisioning`}
                description="The database request was accepted. The new credentials below are shown now so you can copy them into your own tooling."
                action={
                  <Link href={`/app/databases/${created.database.id}`}>
                    <Button variant="secondary">Open database</Button>
                  </Link>
                }
              />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">REST endpoint</div>
                  <div className="mt-3 break-all font-mono text-sm leading-6 text-slate-100">
                    {created.credentials.restUrl}
                  </div>
                  <div className="mt-2 text-sm leading-6 text-slate-400">
                    Public HTTPS endpoint for supported Redis commands.
                  </div>
                  <div className="mt-4">
                    <Button variant="secondary" size="sm" className="gap-2" onClick={() => void handleCopy('REST endpoint', created.credentials.restUrl)}>
                      Copy
                    </Button>
                  </div>
                </div>

                {secureConnectionCards.map((item) => (
                  <SecureValueField
                    key={item.label}
                    label={item.label}
                    value={item.value}
                    preview={item.preview}
                    detail={item.detail}
                    emptyValue="Not available yet"
                    tone="success"
                    onCopy={(value, label) => handleCopy(label, value)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <PresenceSwap activeKey={step}>
              {step === 'basics' ? (
                <div className="grid gap-6">
                  <label className="space-y-2 text-sm text-slate-300">
                    <span>Project</span>
                    <select
                      className="h-12 w-full rounded-2xl border border-white/10 bg-[#101925] px-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20"
                      value={projectId}
                      onChange={(event) => setProjectId(event.target.value)}
                    >
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid gap-6 md:grid-cols-[1fr_0.78fr]">
                    <label className="space-y-2 text-sm text-slate-300">
                      <span>Database name</span>
                      <Input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="session-cache"
                        className="h-12 rounded-2xl bg-[#101925]"
                      />
                      <span className="block text-xs text-slate-500">
                        Use a product-facing name such as `session-cache`, `jobs`, or `feed-store`.
                      </span>
                    </label>
                    <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
                      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Slug preview</div>
                      <div className="mt-3 font-mono text-sm text-slate-100">{slugPreview}</div>
                      <div className="mt-4 text-xs leading-6 text-slate-500">
                        JoStrix uses the slug as the infrastructure-safe identifier for the runtime.
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {step === 'runtime' ? (
                <div className="space-y-6">
                  <div>
                    <div className="text-sm font-medium text-slate-300">Region</div>
                    <div className="mt-3 grid gap-3">
                      {regionOptions.map((region) => (
                        <button
                          key={region.code}
                          type="button"
                          onClick={() => setRegionCode(region.code)}
                          className={cn(
                            'rounded-[28px] border p-5 text-left transition',
                            regionCode === region.code
                              ? 'border-white/16 bg-white/[0.06] text-white'
                              : 'border-white/10 bg-[#101925] text-slate-300 hover:border-white/16',
                          )}
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                                <MapPinned className="h-5 w-5" />
                              </div>
                              <div>
                                <div className="font-medium">{region.label}</div>
                                <div className="text-sm text-slate-400">{region.detail}</div>
                              </div>
                            </div>
                            <Badge tone="neutral" className="bg-black/20 text-slate-300">
                              {region.latency}
                            </Badge>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-medium text-slate-300">Engine compatibility</div>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {engineOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setEngine(option.value)}
                          className={cn(
                            'rounded-[28px] border p-5 text-left transition',
                            engine === option.value
                              ? 'border-white/16 bg-white/[0.06] text-white'
                              : 'border-white/10 bg-[#101925] text-slate-300 hover:border-white/16',
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                              <Server className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="font-medium">{option.label}</div>
                              <div className="text-sm text-slate-400">{option.detail}</div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}

              {step === 'review' ? (
                <div className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    {[
                      ['Project', selectedProject?.name ?? 'No project selected'],
                      ['Database name', normalizedName],
                      ['Region', `${selectedRegion.label} (${selectedRegion.code})`],
                      ['Engine', selectedEngine.label],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
                        <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
                        <div className="mt-3 text-lg font-semibold text-white">{value}</div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-[30px] border border-white/10 bg-[#101925] p-5">
                    <div className="text-sm text-slate-300">
                      JoStrix queues provisioning, issues fresh runtime credentials and REST tokens immediately,
                      and adds the runtime to your inventory while status moves from provisioning to ready.
                    </div>
                  </div>
                </div>
              ) : null}
            </PresenceSwap>
          )}

          {!created ? (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-slate-500">
                {step === 'basics'
                  ? 'Step 1 of 3'
                  : step === 'runtime'
                    ? 'Step 2 of 3'
                    : 'Step 3 of 3'}
              </div>
              <div className="flex flex-wrap gap-3">
                {step !== 'basics' ? (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      setStep(step === 'review' ? 'runtime' : 'basics')
                    }
                  >
                    Back
                  </Button>
                ) : null}
                {step === 'basics' ? (
                  <Button disabled={!canContinueBasics} onClick={() => setStep('runtime')}>
                    Continue
                  </Button>
                ) : null}
                {step === 'runtime' ? (
                  <Button onClick={() => setStep('review')}>
                    Review
                  </Button>
                ) : null}
                {step === 'review' ? (
                  <Button className="gap-2" disabled={submitting} onClick={() => void handleSubmit()}>
                    {submitting ? 'Provisioning...' : 'Create database'}
                    {!submitting ? <ChevronRight className="h-4 w-4" /> : null}
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </MotionSection>
  );
}
