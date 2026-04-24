'use client';

import type { PlanKey } from '@jostrix/config';

export interface ProjectBootstrapState {
  projectId: string;
  projectName: string;
  createdAt: string;
  launchProfile: {
    planKey: PlanKey;
    planLabel: string;
    regionCode: string;
    regionLabel: string;
    engineLabel: string;
  };
  database?: {
    id: string;
    name: string;
    status: string;
    connectionString?: string;
    redissConnectionString?: string | null;
    redisConnectionString?: string | null;
    restUrl?: string;
    redisPassword?: string;
    restToken?: string;
  } | undefined;
  apiKey?: {
    id: string;
    name: string;
    prefix: string;
    secret?: string;
  } | undefined;
}

const PROJECT_BOOTSTRAP_KEY = 'jostrix-project-bootstrap';

function createStorageKey(projectId: string) {
  return `${PROJECT_BOOTSTRAP_KEY}:${projectId}`;
}

export function deriveDefaultDatabaseName(projectName: string) {
  const normalized = projectName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);

  if (!normalized) {
    return 'redis';
  }

  return `${normalized}-redis`.slice(0, 40);
}

export function readProjectBootstrapState(projectId: string) {
  if (typeof window === 'undefined') {
    return null;
  }

  const rawValue = window.sessionStorage.getItem(createStorageKey(projectId));

  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as ProjectBootstrapState;
  } catch {
    window.sessionStorage.removeItem(createStorageKey(projectId));
    return null;
  }
}

export function writeProjectBootstrapState(projectId: string, value: ProjectBootstrapState) {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.setItem(createStorageKey(projectId), JSON.stringify(value));
}

export function clearProjectBootstrapState(projectId: string) {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.removeItem(createStorageKey(projectId));
}
