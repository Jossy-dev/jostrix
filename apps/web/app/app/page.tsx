'use client';

import type { ComponentType } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Database, FolderKanban, ReceiptText, Sparkles } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';
import { CreateProjectForm } from '@/components/dashboard/create-project-form';
import { MotionPage, MotionSection, MotionSurface } from '@/components/dashboard/motion';
import { PanelSkeleton } from '@/components/dashboard/state-patterns';
import { UsageChart } from '@/components/dashboard/usage-chart';
import { apiRequest } from '@/lib/api';
import { useBillingSummary, useDatabases, useProjects } from '@/lib/queries';
import { formatCompactNumber, formatCurrency } from '@/lib/utils';

export default function AppOverviewPage() {
  const projectsQuery = useProjects();
  const databasesQuery = useDatabases();
  const billingQuery = useBillingSummary();

  const projects = projectsQuery.data?.items ?? [];
  const databases = databasesQuery.data?.items ?? [];
  const billing = billingQuery.data;
  const firstDatabaseId = databases[0]?.id;

  const usageQuery = useQuery({
    queryKey: ['database-usage', firstDatabaseId],
    queryFn: () => apiRequest<{ points: { bucketStart: string; commands: number }[] }>(`/databases/${firstDatabaseId}/usage`),
    enabled: Boolean(firstDatabaseId),
  });

  const projectsValue = projectsQuery.isError ? '—' : String(projects.length);
  const databasesValue = databasesQuery.isError ? '—' : String(databases.length);
  const commandValue = billingQuery.isError
    ? '—'
    : formatCompactNumber(Number((billing?.usage as { totalCommands?: number } | undefined)?.totalCommands ?? 0));
  const invoiceValue = billingQuery.isError
    ? '—'
    : formatCurrency(Number((billing?.estimate as { subtotalUsd?: number } | undefined)?.subtotalUsd ?? 0));

  return (
    <MotionPage>
      <MotionSection>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardHeader className="border-b border-white/10 pb-5">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <Badge tone="info" className="rounded-full px-4 py-2">
                  Overview
                </Badge>
                <CardTitle className="mt-4 text-3xl">Everything important at a glance.</CardTitle>
                <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                  Track what is provisioned, what is actively serving traffic, and what your current footprint
                  looks like before diving into any single database.
                </CardDescription>
              </div>
              <Link href="/app/projects#create-project" className="self-start xl:self-auto">
                <Button className="gap-2">
                  New project
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>

          <CardContent className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
            <OverviewMetric
              icon={FolderKanban}
              label="Projects"
              value={projectsValue}
              detail="Active control-plane workspaces"
            />
            <OverviewMetric
              icon={Database}
              label="Databases"
              value={databasesValue}
              detail="Provisioned or queued runtimes"
            />
            <OverviewMetric
              icon={Sparkles}
              label="Monthly commands"
              value={commandValue}
              detail="Metered across the organization"
            />
            <OverviewMetric
              icon={ReceiptText}
              label="Estimated invoice"
              value={invoiceValue}
              detail="Current subtotal projection"
            />
          </CardContent>
        </Card>
      </MotionSection>

      {projectsQuery.isLoading || databasesQuery.isLoading || billingQuery.isLoading ? (
        <div className="grid gap-4 xl:grid-cols-[1.16fr_0.84fr]">
          <PanelSkeleton lines={5} />
          <PanelSkeleton lines={5} />
        </div>
      ) : null}

      {!projectsQuery.isLoading && !databasesQuery.isLoading && !billingQuery.isLoading ? (
        <>
          {!projectsQuery.isError ? (
            <CreateProjectForm compact />
          ) : (
            <MotionSurface>
              <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
                <CardContent className="grid gap-6 p-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                  <div>
                    <Badge tone="neutral" className="rounded-full px-3 py-1.5">
                      Projects panel
                    </Badge>
                    <div className="mt-4 text-3xl font-semibold text-white">
                      Project controls will appear here.
                    </div>
                    <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
                      This space stays reserved for the project-first launch flow even while the control plane
                      reconnects.
                    </p>
                  </div>
                  <div className="flex justify-start lg:justify-end">
                    <Link href="/app/projects">
                      <Button>Open projects</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </MotionSurface>
          )}

          {usageQuery.isLoading ? (
            <PanelSkeleton lines={5} />
          ) : usageQuery.data?.points?.length ? (
            <UsageChart
              title="Recent command activity"
              description="Latest command volume for the most recently created database"
              data={usageQuery.data.points}
            />
          ) : null}

          {!usageQuery.isLoading && !usageQuery.data?.points?.length ? (
            <EmptyUsageSurface
              hasDatabase={Boolean(firstDatabaseId)}
              actionHref={firstDatabaseId ? `/app/databases/${firstDatabaseId}` : '/app/databases'}
            />
          ) : null}
        </>
      ) : null}
    </MotionPage>
  );
}

function OverviewMetric({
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
          <div className="mt-2 text-2xl font-semibold text-white">{value}</div>
          <div className="mt-1 text-sm leading-6 text-slate-400">{detail}</div>
        </div>
      </div>
    </div>
  );
}

function EmptyUsageSurface({
  hasDatabase,
  actionHref,
}: {
  hasDatabase: boolean;
  actionHref: string;
}) {
  return (
    <MotionSurface>
      <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
        <CardHeader className="border-b border-white/10 pb-5">
          <Badge tone="neutral" className="w-fit rounded-full px-3 py-1.5">
            Usage timeline
          </Badge>
          <CardTitle className="mt-4 text-2xl">
            {hasDatabase ? 'Traffic will draw into this chart as it arrives.' : 'A usage chart will appear here once you have a database.'}
          </CardTitle>
          <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
            {hasDatabase
              ? 'The surface is ready. As soon as commands begin flowing through the runtime, JoStrix will render the timeline here.'
              : 'Create a database first, then run commands through Redis or the REST proxy and this view will start filling with live usage.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          <div className="overflow-hidden rounded-[30px] border border-white/10 bg-[#101925]">
            <div className="relative h-[320px]">
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.04)_0%,rgba(255,255,255,0)_100%)]" />
              <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:14.285%_20%,100%_20%] opacity-35" />
              <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 px-6 pb-6">
                {[0.18, 0.3, 0.22, 0.42, 0.28, 0.37, 0.26, 0.33].map((height, index) => (
                  <div
                    key={index}
                    className="flex-1 rounded-t-[18px] bg-white/[0.08]"
                    style={{ height: `${height * 100}%` }}
                  />
                ))}
              </div>
              <div className="absolute inset-0 flex items-center justify-center px-6">
                <div className="rounded-[24px] border border-white/10 bg-black/25 px-5 py-4 text-center text-sm leading-6 text-slate-300 backdrop-blur-sm">
                  No command activity yet
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-start">
            <Link href={actionHref}>
              <Button variant="secondary" className="gap-2">
                {hasDatabase ? 'Open lead database' : 'Open databases'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </MotionSurface>
  );
}
