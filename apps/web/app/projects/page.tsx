'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { defaultLaunchRegion } from '@jostrix/config';
import { ArrowRight, Database, KeyRound, Plus, Server, X } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@jostrix/ui';
import { CreateProjectForm } from '@/components/dashboard/create-project-form';
import { MotionPage, MotionSection, MotionSurface } from '@/components/dashboard/motion';
import { scrollToDashboardAnchor } from '@/lib/dashboard-anchor';
import { useDatabases, useProjects } from '@/lib/queries';

export default function ProjectsPage() {
  const projectsQuery = useProjects();
  const databasesQuery = useDatabases();
  const projects = projectsQuery.data?.items ?? [];
  const databases = databasesQuery.data?.items ?? [];
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    if (window.location.hash !== '#create-project') {
      return;
    }

    setShowCreateForm(true);
  }, [projects.length]);

  useEffect(() => {
    if (!showCreateForm) {
      return;
    }

    scrollToDashboardAnchor('create-project');
  }, [showCreateForm]);

  return (
    <MotionPage>
      <MotionSection>
        <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
          <CardHeader className="border-b border-white/10 pb-5">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <Badge tone="info" className="rounded-full px-4 py-2">
                  Projects
                </Badge>
                <CardTitle className="mt-4 text-3xl">Start here.</CardTitle>
                <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                  Every JoStrix setup starts as a project. Create it once, JoStrix will provision the first Redis
                  database, and the next page becomes your connection screen.
                </CardDescription>
              </div>

              <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
                <SummaryPill label="Projects" value={String(projects.length)} />
                <SummaryPill label="Redis databases" value={String(databases.length)} />
                <SummaryPill
                  label="Start flow"
                  value={projects.length ? 'Add another' : 'Create first'}
                />
              </div>
            </div>
          </CardHeader>
        </Card>
      </MotionSection>

      <section className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-lg font-semibold text-white">Active projects</div>
            <div className="text-sm text-slate-400">
              Open any project to get its connection details, current Redis status, and access setup.
            </div>
          </div>
          <Button
            className="gap-2 self-start"
            onClick={() => {
              setShowCreateForm((current) => !current);
            }}
          >
            {showCreateForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showCreateForm ? 'Hide form' : 'Create new project'}
          </Button>
        </div>

        {projects.length ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {projects.map((project) => {
              const relatedDatabases = databases.filter((database) => database.projectId === project.id);
              const leadDatabase = relatedDatabases[0];

              return (
                <MotionSurface key={project.id}>
                  <Link href={`/app/projects/${project.id}`} className="block">
                    <Card className="h-full overflow-hidden border-white/10 bg-[#0c141d] transition hover:border-white/16">
                      <CardHeader className="border-b border-white/10 pb-5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <CardTitle className="text-2xl">{project.name}</CardTitle>
                            <CardDescription className="mt-3 text-sm leading-6">
                              {project.description ?? 'Redis project'}
                            </CardDescription>
                          </div>
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
                            <ArrowRight className="h-4 w-4" />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="grid gap-3 p-6 sm:grid-cols-3">
                        <ProjectStat
                          icon={Database}
                          label="Redis"
                          value={leadDatabase?.name ?? 'Pending'}
                          detail={leadDatabase ? leadDatabase.status : 'Waiting for first runtime'}
                        />
                        <ProjectStat
                          icon={Server}
                          label="Region"
                          value={leadDatabase?.regionName ?? defaultLaunchRegion.name}
                          detail={leadDatabase ? 'Launch region' : 'Selected at setup'}
                        />
                        <ProjectStat
                          icon={KeyRound}
                          label="Access"
                          value="Keys + secrets"
                          detail="Open project to connect"
                        />
                      </CardContent>
                    </Card>
                  </Link>
                </MotionSurface>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No projects yet"
            description="Create your first Redis project when you are ready, then JoStrix will open the connection details right after."
          />
        )}
      </section>

      {showCreateForm ? <CreateProjectForm /> : null}
    </MotionPage>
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

function ProjectStat({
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
    <div className="rounded-[24px] border border-white/10 bg-[#101925] p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
          <div className="mt-2 text-sm font-medium text-white">{value}</div>
          <div className="mt-1 text-xs leading-5 text-slate-500">{detail}</div>
        </div>
      </div>
    </div>
  );
}
