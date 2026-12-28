import type {
  APIKey,
  Database,
  DatabaseRegion,
  Membership,
  Organization,
  Project,
  UsageRollup,
  User,
} from '@jostrix/db';
import { formatRegionLabel } from '@jostrix/config';
import { buildDatabaseConnectionBundle } from './database-connections.js';
import { toIsoString } from './utils.js';

type MembershipWithOrganization = Membership & { organization: Organization };

export function serializeAuthUser(
  user: User,
  membership: MembershipWithOrganization,
  options: { isAdmin?: boolean } = {},
) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: Boolean(user.emailVerifiedAt),
    organizationId: membership.organizationId,
    organizationName: membership.organization.name,
    role: membership.role.toLowerCase(),
    isAdmin: options.isAdmin ?? false,
  };
}

export function serializeProject(project: Project & { _count?: { databases: number } }) {
  return {
    id: project.id,
    slug: project.slug,
    name: project.name,
    description: project.description,
    createdAt: project.createdAt.toISOString(),
    databaseCount: project._count?.databases ?? 0,
  };
}

export function serializeDatabase(
  database: Database & {
    region: DatabaseRegion;
    project?: Project;
  },
) {
  const connections = buildDatabaseConnectionBundle(database, 'http://127.0.0.1');

  return {
    id: database.id,
    projectId: database.projectId,
    regionCode: database.region.code,
    regionName: formatRegionLabel({
      code: database.region.code,
      name: database.region.name,
    }),
    name: database.name,
    slug: database.slug,
    status: database.status,
    suspensionReason: database.suspensionReason,
    memoryMb: database.memoryMb,
    engine: database.engine,
    endpointHost: database.endpointHost,
    endpointPort: database.endpointPort,
    tlsEndpointHost: database.tlsEndpointHost,
    tlsEndpointPort: database.tlsEndpointPort,
    restBaseUrl: `/rest/${database.id}`,
    connectionStringPreview: connections.preferredConnectionStringPreview,
    createdAt: database.createdAt.toISOString(),
    commandCountMonth: database.commandCountMonth,
    storageUsageMb: database.storageUsageMb,
    bandwidthUsageMb: database.bandwidthUsageMb,
    p95LatencyMs: database.p95LatencyMs,
    p99LatencyMs: database.p99LatencyMs,
    project: database.project
      ? {
          id: database.project.id,
          name: database.project.name,
          slug: database.project.slug,
        }
      : undefined,
  };
}

export function serializeApiKey(apiKey: APIKey) {
  return {
    id: apiKey.id,
    name: apiKey.name,
    prefix: apiKey.prefix,
    scopes: apiKey.scopes,
    createdAt: apiKey.createdAt.toISOString(),
    lastUsedAt: toIsoString(apiKey.lastUsedAt),
  };
}

export function serializeUsageRollups(points: UsageRollup[]) {
  return points.map((point) => ({
    bucketStart: point.bucketStart.toISOString(),
    commands: point.commands,
    bandwidthMb: point.bandwidthMb,
    storageMb: point.storageMb,
    avgLatencyMs: point.avgLatencyMs,
    p95LatencyMs: point.p95LatencyMs,
    p99LatencyMs: point.p99LatencyMs,
  }));
}
