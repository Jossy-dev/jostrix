import { defaultLaunchRegion } from '@jostrix/config';
import { apiRequest } from './api';
import { rememberCredentials, type NewCredentials } from './new-credentials';
import type { DatabaseSummary, ProjectSummary } from './queries';

/** Creates a database and keeps its credentials for the page that shows them once. */
export async function createDatabase(input: { name: string; projectId: string }) {
  const { database, credentials } = await apiRequest<{
    database: DatabaseSummary;
    credentials: NewCredentials;
  }>('/databases', {
    method: 'POST',
    body: JSON.stringify({ ...input, regionCode: defaultLaunchRegion.code }),
  });
  rememberCredentials(database.id, credentials);
  return database;
}

export async function createProject(name: string) {
  const { project } = await apiRequest<{ project: ProjectSummary }>('/projects', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  return project;
}

export async function deleteProject(id: string) {
  await apiRequest(`/projects/${id}`, { method: 'DELETE' });
}

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

export function describeDatabaseStatus({
  status,
  suspensionReason,
  deletedAt,
}: {
  status: string;
  suspensionReason?: string | null | undefined;
  deletedAt?: string | null | undefined;
}): { label: string; tone: StatusTone } {
  if (deletedAt) {
    return { label: 'Deleted', tone: 'neutral' };
  }
  switch (status) {
    case 'READY':
      return { label: 'Ready', tone: 'success' };
    case 'PAUSED':
      return { label: suspensionReason === 'QUOTA' ? 'Paused: allowance used' : 'Suspended', tone: 'danger' };
    case 'FAILED':
      return { label: 'Failed', tone: 'danger' };
    case 'DELETING':
      return { label: 'Deleting', tone: 'warning' };
    default:
      return { label: 'Setting up', tone: 'warning' };
  }
}
