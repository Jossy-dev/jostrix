'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createDatabase, createProject, deleteProject } from '@/lib/databases';
import { useCan, useProjects } from '@/lib/queries';
import { Dialog } from './dialog';
import { NameForm } from './name-form';

const newProject = 'new';

/**
 * Creates a database and opens it. Without a project it creates one with the same name, so a first
 * database takes a single step.
 */
export function CreateDatabaseForm({
  projectId,
  label = 'Name',
  hint,
  submitLabel = 'Create database',
  autoFocus,
  onCancel,
}: {
  /** The project to use. `null` always creates a new one. Leave it out to let people choose. */
  projectId?: string | null;
  label?: string;
  hint?: string;
  submitLabel?: string;
  autoFocus?: boolean;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const selectId = useId();
  const projects = useProjects().data?.items ?? [];
  const canCreateProject = useCan('project:write');
  const [chosenId, setChosenId] = useState<string | null>(null);
  const canChoose = projectId === undefined && projects.length > 0;
  const targetId = projectId === undefined ? (chosenId ?? projects[0]?.id ?? newProject) : (projectId ?? newProject);

  async function handleSubmit(name: string) {
    let createdProjectId: string | null = null;
    try {
      if (targetId === newProject) {
        createdProjectId = (await createProject(name)).id;
      }
      const database = await createDatabase({ name, projectId: createdProjectId ?? targetId });
      router.push(`/app/databases/${database.id}`);
    } catch (error) {
      if (createdProjectId) {
        // Undo the project, so that trying again does not create it twice. The API refuses this if the
        // database does exist and only its response was lost.
        try {
          await deleteProject(createdProjectId);
        } catch {
          toast.error(`The project was created, but not its database. ${error instanceof Error ? error.message : ''}`);
          router.push(`/app/projects/${createdProjectId}`);
          return;
        }
      }
      throw error;
    } finally {
      void queryClient.invalidateQueries();
    }
  }

  return (
    <NameForm
      label={label}
      {...(hint ? { hint } : {})}
      placeholder="my-app"
      submitLabel={submitLabel}
      busyLabel="Creating…"
      autoFocus={autoFocus ?? false}
      onSubmit={handleSubmit}
      {...(onCancel ? { onCancel } : {})}
    >
      {canChoose ? (
        <div className="space-y-2">
          <label htmlFor={selectId} className="block text-sm text-copy">
            Project
          </label>
          <select
            id={selectId}
            value={targetId}
            onChange={(event) => setChosenId(event.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-field px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
            {canCreateProject ? <option value={newProject}>New project with the same name</option> : null}
          </select>
        </div>
      ) : null}
    </NameForm>
  );
}

export function CreateDatabaseDialog({ projectId, onClose }: { projectId?: string; onClose: () => void }) {
  return (
    <Dialog title="New database" onClose={onClose}>
      <div className="mt-5">
        <CreateDatabaseForm {...(projectId ? { projectId } : {})} autoFocus onCancel={onClose} />
      </div>
    </Dialog>
  );
}
