'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, EmptyState } from '@jostrix/ui';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api';
import { useCan, useDatabases, useProjects } from '@/lib/queries';
import { CreateDatabaseDialog } from '../create-database';
import { DatabaseList } from '../database-list';
import { ConfirmDialog, Dialog } from '../dialog';
import { NameForm } from '../name-form';
import { PageHeader } from '../page-header';
import { PanelSkeleton, QueryErrorCard } from '../state-patterns';

const back = { href: '/app/projects', label: 'Projects' };

export default function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const projectsQuery = useProjects();
  const databasesQuery = useDatabases();
  const canEdit = useCan('project:write');
  const canCreate = useCan('database:write');
  const [openDialog, setOpenDialog] = useState<'create' | 'rename' | 'delete' | null>(null);
  const close = () => setOpenDialog(null);

  const failedQuery = [projectsQuery, databasesQuery].find((query) => query.isError && !query.data);
  if (failedQuery) {
    return (
      <QueryErrorCard
        title="This project could not be loaded"
        description={failedQuery.error?.message ?? ''}
        onRetry={() => void failedQuery.refetch()}
      />
    );
  }
  if (!projectsQuery.data || !databasesQuery.data) {
    return <PanelSkeleton lines={3} />;
  }

  const project = projectsQuery.data.items.find((item) => item.id === projectId);
  if (!project) {
    return (
      <div className="space-y-6">
        <PageHeader title="Project not found" back={back} />
        <p className="text-sm text-muted">It may have been deleted, or it belongs to another workspace.</p>
      </div>
    );
  }

  const databases = databasesQuery.data.items.filter((item) => item.projectId === projectId);
  const createButton = canCreate ? <Button onClick={() => setOpenDialog('create')}>New database</Button> : null;

  async function rename(name: string) {
    await apiRequest(`/projects/${projectId}`, { method: 'PATCH', body: JSON.stringify({ name }) });
    await queryClient.invalidateQueries();
    close();
  }

  async function remove() {
    await apiRequest(`/projects/${projectId}`, { method: 'DELETE' });
    toast.success(`${project?.name} was deleted.`);
    router.replace('/app/projects');
    void queryClient.invalidateQueries();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={project.name}
        back={back}
        actions={
          <>
            {canEdit ? (
              <Button variant="secondary" onClick={() => setOpenDialog('rename')}>
                Rename
              </Button>
            ) : null}
            {databases.length ? createButton : null}
          </>
        }
      />
      {databases.length ? (
        <Card className="overflow-hidden border-line bg-surface">
          <DatabaseList databases={databases} showProject={false} />
        </Card>
      ) : (
        <EmptyState title="No databases in this project" action={createButton} />
      )}

      {canEdit && databases.length === 0 ? (
        <Button variant="danger" onClick={() => setOpenDialog('delete')}>
          Delete project
        </Button>
      ) : null}

      {openDialog === 'create' ? <CreateDatabaseDialog projectId={projectId} onClose={close} /> : null}
      {openDialog === 'rename' ? (
        <Dialog title="Rename project" onClose={close}>
          <div className="mt-5">
            <NameForm
              label="Project name"
              initialName={project.name}
              submitLabel="Save"
              busyLabel="Saving…"
              autoFocus
              requireChange
              onSubmit={rename}
              onCancel={close}
            />
          </div>
        </Dialog>
      ) : null}
      {openDialog === 'delete' ? (
        <ConfirmDialog
          title={`Delete ${project.name}?`}
          confirmLabel="Delete project"
          busyLabel="Deleting…"
          danger
          onConfirm={remove}
          onClose={close}
        >
          <p>Its past usage records are deleted too. This cannot be undone.</p>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
