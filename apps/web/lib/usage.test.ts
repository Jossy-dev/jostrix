import { describe, expect, it } from 'vitest';
import { defaultLaunchRegion } from '@jostrix/config';
import { buildComparisonChartData, buildUsageWorkspaceModel } from './usage';

const projects = [
  {
    id: 'project_1',
    name: 'Checkout API',
    slug: 'checkout-api',
    createdAt: '2026-04-12T00:00:00.000Z',
    description: null,
    databaseCount: 1,
  },
  {
    id: 'project_2',
    name: 'Search API',
    slug: 'search-api',
    createdAt: '2026-04-12T00:00:00.000Z',
    description: null,
    databaseCount: 1,
  },
];

const databases = [
  {
    id: 'db_1',
    projectId: 'project_1',
    regionCode: defaultLaunchRegion.code,
    regionName: defaultLaunchRegion.name,
    name: 'checkout-redis',
    slug: 'checkout-redis',
    status: 'READY',
    engine: 'REDIS',
    restBaseUrl: '/rest/db_1',
    createdAt: '2026-04-12T00:00:00.000Z',
    commandCountMonth: 1200,
    bandwidthUsageMb: 48,
    storageUsageMb: 12,
  },
  {
    id: 'db_2',
    projectId: 'project_2',
    regionCode: defaultLaunchRegion.code,
    regionName: defaultLaunchRegion.name,
    name: 'search-redis',
    slug: 'search-redis',
    status: 'READY',
    engine: 'REDIS',
    restBaseUrl: '/rest/db_2',
    createdAt: '2026-04-12T00:00:00.000Z',
    commandCountMonth: 800,
    bandwidthUsageMb: 24,
    storageUsageMb: 8,
  },
];

describe('buildUsageWorkspaceModel', () => {
  it('aggregates total and project usage from database and rollup data', () => {
    const model = buildUsageWorkspaceModel(projects, databases, [
      {
        databaseId: 'db_1',
        summary: {
          commands: 1200,
          bandwidthMb: 48,
          storageMb: 12,
        },
        points: [
          { bucketStart: '2026-04-12T10:00:00.000Z', commands: 100 },
          { bucketStart: '2026-04-12T11:00:00.000Z', commands: 140 },
        ],
      },
      {
        databaseId: 'db_2',
        summary: {
          commands: 800,
          bandwidthMb: 24,
          storageMb: 8,
        },
        points: [
          { bucketStart: '2026-04-12T10:00:00.000Z', commands: 60 },
          { bucketStart: '2026-04-12T12:00:00.000Z', commands: 90 },
        ],
      },
    ]);

    expect(model.options.map((item) => item.label)).toEqual(['Total', 'Checkout API', 'Search API']);
    expect(model.scopes.total.commands).toBe(2000);
    expect(model.scopes.project_1!.commands).toBe(1200);
    expect(model.scopes.project_2!.storageMb).toBe(8);
    expect(model.scopes.total.points).toEqual([
      { bucketStart: '2026-04-12T10:00:00.000Z', commands: 160, bandwidthMb: 0, storageMb: 0 },
      { bucketStart: '2026-04-12T11:00:00.000Z', commands: 140, bandwidthMb: 0, storageMb: 0 },
      { bucketStart: '2026-04-12T12:00:00.000Z', commands: 90, bandwidthMb: 0, storageMb: 0 },
    ]);
  });
});

describe('buildComparisonChartData', () => {
  it('merges primary and compare points by bucket', () => {
    const comparison = buildComparisonChartData(
      {
        id: 'total',
        label: 'Total',
        commands: 0,
        bandwidthMb: 0,
        storageMb: 0,
        projectCount: 2,
        databaseCount: 2,
        points: [
          { bucketStart: '2026-04-12T10:00:00.000Z', commands: 160 },
          { bucketStart: '2026-04-12T11:00:00.000Z', commands: 140 },
        ],
      },
      {
        id: 'project_1',
        label: 'Checkout API',
        commands: 0,
        bandwidthMb: 0,
        storageMb: 0,
        projectCount: 1,
        databaseCount: 1,
        points: [
          { bucketStart: '2026-04-12T10:00:00.000Z', commands: 100 },
          { bucketStart: '2026-04-12T12:00:00.000Z', commands: 40 },
        ],
      },
    );

    expect(comparison).toEqual([
      { bucketStart: '2026-04-12T10:00:00.000Z', primary: 160, compare: 100 },
      { bucketStart: '2026-04-12T11:00:00.000Z', primary: 140, compare: 0 },
      { bucketStart: '2026-04-12T12:00:00.000Z', primary: 0, compare: 40 },
    ]);
  });
});
