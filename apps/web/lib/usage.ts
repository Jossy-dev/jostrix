'use client';

import type { DatabaseSummary, ProjectSummary } from './queries';

export interface UsagePoint {
  bucketStart: string;
  commands: number;
  bandwidthMb?: number;
  storageMb?: number;
}

export interface DatabaseUsageSummary {
  commands: number;
  bandwidthMb: number;
  storageMb: number;
  p95Ms?: number;
  p99Ms?: number;
}

export interface DatabaseUsageRecord {
  databaseId: string;
  summary: DatabaseUsageSummary;
  points: UsagePoint[];
}

export interface UsageScopeOption {
  id: string;
  label: string;
  projectId?: string;
}

export interface UsageScopeSummary {
  id: string;
  label: string;
  commands: number;
  bandwidthMb: number;
  storageMb: number;
  projectCount: number;
  databaseCount: number;
  points: UsagePoint[];
}

export interface UsageWorkspaceModel {
  options: UsageScopeOption[];
  scopes: {
    total: UsageScopeSummary;
  } & Record<string, UsageScopeSummary>;
}

function roundMetric(value: number) {
  return Number(value.toFixed(2));
}

function createEmptySummary(id: string, label: string, projectCount = 0): UsageScopeSummary {
  return {
    id,
    label,
    commands: 0,
    bandwidthMb: 0,
    storageMb: 0,
    projectCount,
    databaseCount: 0,
    points: [],
  };
}

function mergePoints(points: UsagePoint[]) {
  const pointMap = new Map<string, UsagePoint>();

  for (const point of points) {
    const existing = pointMap.get(point.bucketStart);

    if (!existing) {
      pointMap.set(point.bucketStart, {
        bucketStart: point.bucketStart,
        commands: Number(point.commands ?? 0),
        bandwidthMb: Number(point.bandwidthMb ?? 0),
        storageMb: Number(point.storageMb ?? 0),
      });
      continue;
    }

    existing.commands += Number(point.commands ?? 0);
    existing.bandwidthMb = Number(existing.bandwidthMb ?? 0) + Number(point.bandwidthMb ?? 0);
    existing.storageMb = Number(existing.storageMb ?? 0) + Number(point.storageMb ?? 0);
  }

  return [...pointMap.values()]
    .sort((left, right) => left.bucketStart.localeCompare(right.bucketStart))
    .map((point) => ({
      bucketStart: point.bucketStart,
      commands: point.commands,
      bandwidthMb: roundMetric(Number(point.bandwidthMb ?? 0)),
      storageMb: roundMetric(Number(point.storageMb ?? 0)),
    }));
}

export function buildUsageWorkspaceModel(
  projects: ProjectSummary[],
  databases: DatabaseSummary[],
  usageRecords: DatabaseUsageRecord[],
): UsageWorkspaceModel {
  const projectScopes = new Map<string, UsageScopeSummary>();

  for (const project of projects) {
    projectScopes.set(project.id, createEmptySummary(project.id, project.name, 1));
  }

  for (const database of databases) {
    const projectScope = projectScopes.get(database.projectId);

    if (!projectScope) {
      continue;
    }

    projectScope.databaseCount += 1;
    projectScope.commands += Number(database.commandCountMonth ?? 0);
    projectScope.bandwidthMb += Number(database.bandwidthUsageMb ?? 0);
    projectScope.storageMb += Number(database.storageUsageMb ?? 0);
  }

  for (const usageRecord of usageRecords) {
    const database = databases.find((item) => item.id === usageRecord.databaseId);

    if (!database) {
      continue;
    }

    const projectScope = projectScopes.get(database.projectId);

    if (!projectScope) {
      continue;
    }

    projectScope.points.push(...usageRecord.points);
  }

  const normalizedProjectScopes = Object.fromEntries(
    [...projectScopes.entries()].map(([projectId, scope]) => [
      projectId,
      {
        ...scope,
        bandwidthMb: roundMetric(scope.bandwidthMb),
        storageMb: roundMetric(scope.storageMb),
        points: mergePoints(scope.points),
      },
    ]),
  ) as Record<string, UsageScopeSummary>;

  const totalSummary = createEmptySummary('total', 'Total usage', projects.length);

  for (const database of databases) {
    totalSummary.databaseCount += 1;
    totalSummary.commands += Number(database.commandCountMonth ?? 0);
    totalSummary.bandwidthMb += Number(database.bandwidthUsageMb ?? 0);
    totalSummary.storageMb += Number(database.storageUsageMb ?? 0);
  }

  for (const scope of Object.values(normalizedProjectScopes)) {
    totalSummary.points.push(...scope.points);
  }

  const scopes = {
    total: {
      ...totalSummary,
      bandwidthMb: roundMetric(totalSummary.bandwidthMb),
      storageMb: roundMetric(totalSummary.storageMb),
      points: mergePoints(totalSummary.points),
    },
    ...normalizedProjectScopes,
  } satisfies UsageWorkspaceModel['scopes'];

  const options: UsageScopeOption[] = [
    { id: 'total', label: 'Total' },
    ...projects.map((project) => ({
      id: project.id,
      label: project.name,
      projectId: project.id,
    })),
  ];

  return {
    options,
    scopes,
  };
}

export function buildComparisonChartData(primary: UsageScopeSummary, compare?: UsageScopeSummary | null) {
  const pointMap = new Map<
    string,
    {
      bucketStart: string;
      primary: number;
      compare: number;
    }
  >();

  for (const point of primary.points) {
    pointMap.set(point.bucketStart, {
      bucketStart: point.bucketStart,
      primary: Number(point.commands ?? 0),
      compare: 0,
    });
  }

  if (compare) {
    for (const point of compare.points) {
      const existing = pointMap.get(point.bucketStart);

      if (existing) {
        existing.compare = Number(point.commands ?? 0);
        continue;
      }

      pointMap.set(point.bucketStart, {
        bucketStart: point.bucketStart,
        primary: 0,
        compare: Number(point.commands ?? 0),
      });
    }
  }

  return [...pointMap.values()].sort((left, right) => left.bucketStart.localeCompare(right.bucketStart));
}
