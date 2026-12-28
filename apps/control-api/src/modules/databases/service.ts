import { databaseMemoryFor, resolvePlan, type PlanPolicy } from '@jostrix/config';
import { DatabaseStatus, encryptSecret, prisma, type Prisma } from '@jostrix/db';
import { createSecret, sha256 } from '@jostrix/runtime';
import { env } from '../../env.js';
import { buildDatabaseConnectionBundle } from '../../lib/database-connections.js';
import { enqueueProvisioningTask } from '../../lib/queue.js';
import { uniqueSlug } from '../../lib/slugs.js';

export interface DatabaseSecrets {
  redisPassword: string;
  restToken: string;
}

/** An expected failure that the route turns into a response with this status. */
export class DatabaseServiceError extends Error {
  readonly expose = true;

  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export function generateSecrets(): DatabaseSecrets {
  return { redisPassword: createSecret('jxpwd', 24), restToken: createSecret('jxrt', 24) };
}

export function buildCredentialRows(databaseId: string, { redisPassword, restToken }: DatabaseSecrets) {
  const now = new Date();
  return [
    {
      databaseId,
      type: 'REDIS_PASSWORD' as const,
      label: 'default',
      secretCiphertext: encryptSecret(redisPassword, env.ENCRYPTION_KEY),
      lastFour: redisPassword.slice(-4),
      lastRevealedAt: now,
    },
    {
      databaseId,
      type: 'REST_TOKEN' as const,
      label: 'default',
      tokenPrefix: restToken.slice(0, 12),
      tokenHash: sha256(restToken),
      lastFour: restToken.slice(-4),
      lastRevealedAt: now,
    },
  ];
}

/** The one-time response that shows new secrets to their owner. */
export function buildCredentialsResponse(
  database: Parameters<typeof buildDatabaseConnectionBundle>[0],
  secrets: DatabaseSecrets,
) {
  const connections = buildDatabaseConnectionBundle(database, env.CONTROL_API_URL, secrets.redisPassword);
  return {
    ...secrets,
    connectionString: connections.preferredConnectionString,
    redissConnectionString: connections.rediss?.connectionString ?? null,
    redisConnectionString: connections.redis?.connectionString ?? null,
    restUrl: connections.rest.url,
  };
}

async function reserveHost(tx: Prisma.TransactionClient, regionId: string, plan: PlanPolicy) {
  const hosts = await tx.deploymentHost.findMany({
    where: { regionId, isActive: true },
    orderBy: { createdAt: 'asc' },
  });

  for (const host of hosts) {
    const memoryMb = databaseMemoryFor(plan, host.capacityMb);
    // Locking the host makes concurrent requests queue up, so capacity cannot be oversold.
    await tx.$queryRaw`SELECT id FROM "DeploymentHost" WHERE id = ${host.id} FOR UPDATE`;
    const { _sum } = await tx.database.aggregate({
      where: { hostId: host.id, deletedAt: null },
      _sum: { memoryMb: true },
    });
    if ((_sum.memoryMb ?? 0) + memoryMb <= host.capacityMb) {
      return { host, memoryMb };
    }
  }

  throw new DatabaseServiceError(
    503,
    'This region is full right now. Please try again later or contact support.',
  );
}

export async function createDatabase(input: {
  organizationId: string;
  projectId: string;
  name: string;
  regionCode: string;
  engine: 'REDIS' | 'VALKEY';
}) {
  const [project, billingAccount, region] = await Promise.all([
    prisma.project.findFirst({
      where: { id: input.projectId, organizationId: input.organizationId },
      include: { environments: { orderBy: { createdAt: 'asc' }, take: 1 } },
    }),
    prisma.billingAccount.findUnique({ where: { organizationId: input.organizationId } }),
    prisma.databaseRegion.findUnique({ where: { code: input.regionCode } }),
  ]);

  if (!project) {
    throw new DatabaseServiceError(404, 'Project not found.');
  }
  if (!region) {
    throw new DatabaseServiceError(400, 'Region is not currently available.');
  }

  const plan = resolvePlan(billingAccount?.planKey);
  const secrets = generateSecrets();
  const slug = await uniqueSlug(input.name, 'database', async (candidate) => {
    const existing = await prisma.database.findUnique({
      where: { projectId_slug: { projectId: project.id, slug: candidate } },
      select: { id: true },
    });
    return existing !== null;
  });

  const { database, taskId } = await prisma.$transaction(async (tx) => {
    const { host, memoryMb } = await reserveHost(tx, region.id, plan);
    const activeDatabases = await tx.database.count({
      where: {
        organizationId: input.organizationId,
        deletedAt: null,
        status: { not: DatabaseStatus.DELETING },
      },
    });
    if (activeDatabases >= plan.maxDatabases) {
      throw new DatabaseServiceError(
        402,
        `Your ${plan.name} plan includes ${plan.maxDatabases} databases. Delete one or change your plan.`,
      );
    }

    const database = await tx.database.create({
      data: {
        organizationId: input.organizationId,
        projectId: project.id,
        environmentId: project.environments[0]?.id ?? null,
        regionId: region.id,
        hostId: host.id,
        planKey: plan.key,
        memoryMb,
        name: input.name,
        slug,
        engine: input.engine,
        provider: host.provider,
      },
      include: { region: true, project: true },
    });
    await tx.databaseCredential.createMany({ data: buildCredentialRows(database.id, secrets) });
    const task = await tx.provisioningTask.create({
      data: { databaseId: database.id, hostId: host.id, type: 'CREATE_DATABASE', input: {} },
    });
    return { database, taskId: task.id };
  });

  await enqueueProvisioningTask(taskId);
  return { database, secrets };
}

export async function requestDatabaseDeletion(database: { id: string; hostId: string | null }) {
  const [, task] = await prisma.$transaction([
    prisma.database.update({
      where: { id: database.id },
      data: { status: 'DELETING', suspensionReason: null },
    }),
    prisma.provisioningTask.create({
      data: { databaseId: database.id, hostId: database.hostId, type: 'DELETE_DATABASE', input: {} },
    }),
  ]);
  await enqueueProvisioningTask(task.id);
}

/** Starts over with the same settings and passwords. Only a database that never ran can be retried. */
export async function retryDatabase(database: { id: string; hostId: string | null }) {
  const task = await prisma.$transaction(async (tx) => {
    // The status is part of the condition so that two clicks cannot queue two tasks.
    const { count } = await tx.database.updateMany({
      where: { id: database.id, status: 'FAILED', lastProvisionedAt: null, deletedAt: null },
      data: { status: 'PROVISIONING' },
    });
    if (count === 0) {
      throw new DatabaseServiceError(409, 'Only a database that failed to start can be retried.');
    }
    return tx.provisioningTask.create({
      data: { databaseId: database.id, hostId: database.hostId, type: 'CREATE_DATABASE', input: {} },
    });
  });
  await enqueueProvisioningTask(task.id);
}
