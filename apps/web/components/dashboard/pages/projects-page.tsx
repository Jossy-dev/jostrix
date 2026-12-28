'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Card, EmptyState } from '@jostrix/ui';
import { useCan, useProjects } from '@/lib/queries';
import { formatDate } from '@/lib/utils';
import { CreateDatabaseForm } from '../create-database';
import { DataTable } from '../data-table';
import { Dialog } from '../dialog';
import { PageHeader } from '../page-header';
import { PanelSkeleton, QueryErrorCard } from '../state-patterns';

export default function ProjectsPage() {
  const query = useProjects();
  const canCreate = useCan('project:write');
  const [isCreating, setIsCreating] = useState(false);
  const projects = query.data?.items;
  const createButton = canCreate ? <Button onClick={() => setIsCreating(true)}>New project</Button> : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Projects" actions={projects?.length ? createButton : null} />
      {!projects ? (
        query.isError ? (
          <QueryErrorCard
            title="Your projects could not be loaded"
            description={query.error.message}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <PanelSkeleton lines={3} />
        )
      ) : projects.length ? (
        <Card className="overflow-hidden border-line bg-surface">
          <DataTable
            caption="Projects"
            items={projects}
            emptyMessage="No projects yet."
            minWidthClass="min-w-0"
            columns={[
              {
                header: 'Name',
                render: (item) => (
                  <Link
                    href={`/app/projects/${item.id}`}
                    className="break-words font-medium text-ink underline-offset-4 hover:underline"
                  >
                    {item.name}
                  </Link>
                ),
              },
              { header: 'Databases', render: (item) => item.databaseCount },
              { header: 'Created', render: (item) => formatDate(item.createdAt) },
            ]}
          />
        </Card>
      ) : (
        <EmptyState
          title="No projects yet"
          description="A project groups the databases of one app."
          action={createButton}
        />
      )}
      {isCreating ? (
        <Dialog title="New project" onClose={() => setIsCreating(false)}>
          <div className="mt-5">
            <CreateDatabaseForm
              projectId={null}
              label="Project name"
              hint="Comes with a first database."
              submitLabel="Create project"
              autoFocus
              onCancel={() => setIsCreating(false)}
            />
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
