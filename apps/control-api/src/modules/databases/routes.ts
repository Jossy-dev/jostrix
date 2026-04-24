import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  DatabaseStatus,
  decryptSecret,
  ensureControlPlaneBootstrap,
  encryptSecret,
  prisma,
  type DatabaseCredential,
} from '@jostrix/db';
import { hasPermission, planCatalog } from '@jostrix/config';
import { createSecret, queueNames, sha256 } from '@jostrix/runtime';
import { writeAuditLog } from '../../lib/audit.js';
import { buildDatabaseConnectionBundle } from '../../lib/database-connections.js';
import { env } from '../../env.js';
import { runtimeProvider } from '../../lib/runtime-provider.js';
import { serializeDatabase, serializeUsageRollups } from '../../lib/serializers.js';
import { provisioningQueue } from '../../lib/queue.js';
import { slugify, toIsoString } from '../../lib/utils.js';

const createDatabaseSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().min(2).max(80),
  regionCode: z.string().min(2),
  engine: z.enum(['REDIS', 'VALKEY']).default('VALKEY'),
});

export const databaseRoutes: FastifyPluginAsync = async (app) => {
  function runtimeContainerInput(database: { id: string; internalHost: string | null }, password: string) {
    return {
      databaseId: database.id,
      password,
      ...(database.internalHost ? { containerName: database.internalHost } : {}),
    };
  }

  function rotateRuntimeInput(
    database: { id: string; internalHost: string | null },
    currentPassword: string,
    nextPassword: string,
  ) {
    return {
      databaseId: database.id,
      currentPassword,
      nextPassword,
      ...(database.internalHost ? { containerName: database.internalHost } : {}),
    };
  }

  app.get('/databases', { schema: { tags: ['databases'], summary: 'List databases' } }, async (request) => {
    const auth = await request.requireAuth();
    const databases = await prisma.database.findMany({
      where: {
        organizationId: auth.organizationId,
        deletedAt: null,
      },
      include: {
        region: true,
        project: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      items: databases.map(serializeDatabase),
    };
  });

  app.post('/databases', { schema: { tags: ['databases'], summary: 'Create a database' } }, async (request, reply) => {
    const auth = await request.requireAuth();
    request.assertCsrf();
    await ensureControlPlaneBootstrap();

    if (!hasPermission(auth.role, 'database:write')) {
      throw app.httpErrors.forbidden('You do not have permission to create databases.');
    }

    const input = createDatabaseSchema.parse(request.body);
    const project = await prisma.project.findFirst({
      where: {
        id: input.projectId,
        organizationId: auth.organizationId,
      },
    });

    if (!project) {
      throw app.httpErrors.notFound('Project not found.');
    }

    const billingAccount = await prisma.billingAccount.findUnique({
      where: { organizationId: auth.organizationId },
    });
    const planKey = billingAccount?.planKey ?? 'free';
    const plan = planCatalog[planKey as keyof typeof planCatalog];

    const activeDbCount = await prisma.database.count({
      where: {
        organizationId: auth.organizationId,
        deletedAt: null,
        status: { not: DatabaseStatus.DELETING },
      },
    });

    if (activeDbCount >= plan.maxDatabases) {
      throw app.httpErrors.paymentRequired(
        `The ${plan.name} plan includes up to ${plan.maxDatabases} databases.`,
      );
    }

    const region = await prisma.databaseRegion.findUnique({
      where: { code: input.regionCode },
      include: {
        hosts: {
          where: { isActive: true },
          take: 1,
        },
      },
    });

    const selectedHost = region?.hosts[0];

    if (!region || !selectedHost) {
      throw app.httpErrors.badRequest('Region is not currently available.');
    }

    const baseSlug = slugify(input.name);
    const existingCount = await prisma.database.count({
      where: {
        projectId: project.id,
        slug: { startsWith: baseSlug },
      },
    });

    const redisPassword = createSecret('jxpwd', 18);
    const restToken = createSecret('jxrt', 18);

    const created = await prisma.$transaction(async (tx) => {
      const environment = await tx.environment.findFirst({
        where: { projectId: project.id },
        orderBy: { createdAt: 'asc' },
      });

      const database = await tx.database.create({
        data: {
          organizationId: auth.organizationId,
          projectId: project.id,
          environmentId: environment?.id ?? null,
          regionId: region.id,
          hostId: selectedHost.id,
          planKey,
          name: input.name,
          slug: existingCount === 0 ? baseSlug : `${baseSlug}-${existingCount + 1}`,
          engine: input.engine,
          provider: selectedHost.provider,
          status: 'PROVISIONING',
        },
        include: {
          region: true,
          project: true,
        },
      });

      await tx.databaseCredential.createMany({
        data: [
          {
            databaseId: database.id,
            type: 'REDIS_PASSWORD',
            label: 'default',
            secretCiphertext: encryptSecret(redisPassword, env.ENCRYPTION_KEY),
            lastFour: redisPassword.slice(-4),
            lastRevealedAt: new Date(),
          },
          {
            databaseId: database.id,
            type: 'REST_TOKEN',
            label: 'default',
            tokenPrefix: restToken.slice(0, 12),
            tokenHash: sha256(restToken),
            lastFour: restToken.slice(-4),
            lastRevealedAt: new Date(),
          },
        ],
      });

      const task = await tx.provisioningTask.create({
        data: {
          databaseId: database.id,
          hostId: database.hostId,
          type: 'CREATE_DATABASE',
          status: 'QUEUED',
          input: {
            databaseId: database.id,
            slug: database.slug,
            planKey,
          },
        },
      });

      return { database, task };
    });

    const hydratedDatabase = await prisma.database.findUniqueOrThrow({
      where: { id: created.database.id },
      include: {
        region: true,
        project: true,
      },
    });

    await provisioningQueue.add(queueNames.provisioning, {
      taskId: created.task.id,
      databaseId: created.database.id,
      type: 'CREATE_DATABASE',
    });

    await writeAuditLog({
      organizationId: auth.organizationId,
      databaseId: created.database.id,
      actorUserId: auth.userId,
      action: 'database.created',
      targetType: 'database',
      targetId: created.database.id,
      metadata: {
        regionCode: region.code,
        engine: input.engine,
      },
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    });

    const connections = buildDatabaseConnectionBundle(created.database, env.CONTROL_API_URL, redisPassword);

    return reply.code(201).send({
      database: serializeDatabase(hydratedDatabase),
      credentials: {
        redisPassword,
        restToken,
        connectionString: connections.preferredConnectionString,
        redissConnectionString: connections.rediss?.connectionString ?? null,
        redisConnectionString: connections.redis?.connectionString ?? null,
        restUrl: connections.rest.url,
      },
    });
  });

  app.get('/databases/:id', { schema: { tags: ['databases'], summary: 'Get database details' } }, async (request) => {
    const auth = await request.requireAuth();
    const params = z.object({ id: z.string() }).parse(request.params);

    const database = await prisma.database.findFirst({
      where: {
        id: params.id,
        organizationId: auth.organizationId,
      },
      include: {
        region: true,
        project: true,
        credentials: {
          where: { revokedAt: null },
          orderBy: { createdAt: 'desc' },
        },
        tasks: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!database) {
      throw app.httpErrors.notFound('Database not found.');
    }

    const redisCredential = database.credentials.find(
      (item) => item.type === 'REDIS_PASSWORD',
    ) as DatabaseCredential | undefined;
    const restCredential = database.credentials.find((item) => item.type === 'REST_TOKEN');
    const connections = buildDatabaseConnectionBundle(database, env.CONTROL_API_URL);

    return {
      database: {
        ...serializeDatabase(database),
        host: database.endpointHost,
        port: database.endpointPort,
        tlsHost: database.tlsEndpointHost,
        tlsPort: database.tlsEndpointPort,
        restUrl: connections.rest.url,
        connections,
        lastHealthCheckAt: toIsoString(database.lastHealthCheckAt),
        tokenPreview: restCredential?.tokenPrefix
          ? `${restCredential.tokenPrefix}••••${restCredential.lastFour ?? ''}`
          : null,
        redisPasswordPreview: redisCredential?.lastFour ? `••••${redisCredential.lastFour}` : null,
        recentTasks: database.tasks.map((task) => ({
          id: task.id,
          type: task.type,
          status: task.status,
          createdAt: task.createdAt.toISOString(),
          finishedAt: task.finishedAt?.toISOString() ?? null,
          errorMessage: task.errorMessage,
        })),
      },
    };
  });

  app.delete('/databases/:id', { schema: { tags: ['databases'], summary: 'Delete a database' } }, async (request, reply) => {
    const auth = await request.requireAuth();
    request.assertCsrf();

    if (!hasPermission(auth.role, 'database:delete')) {
      throw app.httpErrors.forbidden('You do not have permission to delete databases.');
    }

    const params = z.object({ id: z.string() }).parse(request.params);
    const database = await prisma.database.findFirst({
      where: {
        id: params.id,
        organizationId: auth.organizationId,
      },
    });

    if (!database) {
      throw app.httpErrors.notFound('Database not found.');
    }

    const task = await prisma.$transaction(async (tx) => {
      await tx.database.update({
        where: { id: database.id },
        data: {
          status: 'DELETING',
        },
      });
      return tx.provisioningTask.create({
        data: {
          databaseId: database.id,
          hostId: database.hostId,
          type: 'DELETE_DATABASE',
          status: 'QUEUED',
          input: {},
        },
      });
    });

    await provisioningQueue.add(queueNames.provisioning, {
      taskId: task.id,
      databaseId: database.id,
      type: 'DELETE_DATABASE',
    });

    await writeAuditLog({
      organizationId: auth.organizationId,
      databaseId: database.id,
      actorUserId: auth.userId,
      action: 'database.deletion_requested',
      targetType: 'database',
      targetId: database.id,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    });

    return reply.code(202).send({ queued: true });
  });

  app.post('/databases/:id/rotate-credentials', { schema: { tags: ['databases'], summary: 'Rotate database credentials' } }, async (request) => {
    const auth = await request.requireAuth();
    request.assertCsrf();

    const params = z.object({ id: z.string() }).parse(request.params);
    const database = await prisma.database.findFirst({
      where: {
        id: params.id,
        organizationId: auth.organizationId,
      },
      include: {
        credentials: {
          where: { revokedAt: null },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!database || database.status !== DatabaseStatus.READY) {
      throw app.httpErrors.notFound('Database not found or not ready.');
    }

    const currentPassword = database.credentials.find((item) => item.type === 'REDIS_PASSWORD');
    if (!currentPassword?.secretCiphertext) {
      throw app.httpErrors.conflict('Database password is missing.');
    }

    const nextPassword = createSecret('jxpwd', 18);
    const nextRestToken = createSecret('jxrt', 18);
    const oldPassword = decryptSecret(currentPassword.secretCiphertext, env.ENCRYPTION_KEY);
    let rotatedPassword = nextPassword;

    try {
      const result = await runtimeProvider.rotateCredentials(
        rotateRuntimeInput(database, oldPassword, nextPassword),
      );
      rotatedPassword = result.password;
    } catch (error) {
      throw app.httpErrors.badGateway(
        error instanceof Error
          ? `Unable to rotate runtime credentials right now: ${error.message}`
          : 'Unable to rotate runtime credentials right now.',
      );
    }

    await prisma.$transaction([
      prisma.databaseCredential.updateMany({
        where: { databaseId: database.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      prisma.databaseCredential.createMany({
        data: [
          {
            databaseId: database.id,
            type: 'REDIS_PASSWORD',
            label: 'default',
            secretCiphertext: encryptSecret(rotatedPassword, env.ENCRYPTION_KEY),
            lastFour: rotatedPassword.slice(-4),
            lastRevealedAt: new Date(),
          },
          {
            databaseId: database.id,
            type: 'REST_TOKEN',
            label: 'default',
            tokenPrefix: nextRestToken.slice(0, 12),
            tokenHash: sha256(nextRestToken),
            lastFour: nextRestToken.slice(-4),
            lastRevealedAt: new Date(),
          },
        ],
      }),
    ]);

    await writeAuditLog({
      organizationId: auth.organizationId,
      databaseId: database.id,
      actorUserId: auth.userId,
      action: 'database.credentials_rotated',
      targetType: 'database',
      targetId: database.id,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    });

    const connections = buildDatabaseConnectionBundle(database, env.CONTROL_API_URL, rotatedPassword);

    return {
      credentials: {
        redisPassword: rotatedPassword,
        restToken: nextRestToken,
        connectionString: connections.preferredConnectionString,
        redissConnectionString: connections.rediss?.connectionString ?? null,
        redisConnectionString: connections.redis?.connectionString ?? null,
        restUrl: connections.rest.url,
      },
    };
  });

  app.post('/databases/:id/health-check', { schema: { tags: ['databases'], summary: 'Run a runtime health check' } }, async (request) => {
    const auth = await request.requireAuth();
    request.assertCsrf();

    const params = z.object({ id: z.string() }).parse(request.params);
    const database = await prisma.database.findFirst({
      where: {
        id: params.id,
        organizationId: auth.organizationId,
      },
      include: {
        credentials: {
          where: {
            type: 'REDIS_PASSWORD',
            revokedAt: null,
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!database) {
      throw app.httpErrors.notFound('Database not found.');
    }

    const redisCredential = database.credentials[0];
    if (!redisCredential?.secretCiphertext) {
      throw app.httpErrors.conflict('Database password is missing.');
    }

    const password = decryptSecret(redisCredential.secretCiphertext, env.ENCRYPTION_KEY);
    let health;

    try {
      health = await runtimeProvider.checkHealth(runtimeContainerInput(database, password));
    } catch (error) {
      throw app.httpErrors.badGateway(
        error instanceof Error
          ? `Unable to check runtime health right now: ${error.message}`
          : 'Unable to check runtime health right now.',
      );
    }

    const nextStatus =
      health.status === 'ready' && health.ok ? DatabaseStatus.READY : DatabaseStatus.FAILED;

    await prisma.database.update({
      where: { id: database.id },
      data: {
        status: nextStatus,
        lastHealthCheckAt: new Date(health.checkedAt),
      },
    });

    return {
      health: {
        ...health,
        databaseStatus: nextStatus,
      },
    };
  });

  app.get('/databases/:id/usage', { schema: { tags: ['databases'], summary: 'Get database usage and trend data' } }, async (request) => {
    const auth = await request.requireAuth();
    const params = z.object({ id: z.string() }).parse(request.params);

    const database = await prisma.database.findFirst({
      where: {
        id: params.id,
        organizationId: auth.organizationId,
      },
      include: {
        usageRollups: {
          orderBy: { bucketStart: 'asc' },
          take: 24,
        },
      },
    });

    if (!database) {
      throw app.httpErrors.notFound('Database not found.');
    }

    return {
      summary: {
        commands: database.commandCountMonth,
        bandwidthMb: database.bandwidthUsageMb,
        storageMb: database.storageUsageMb,
        p95Ms: database.p95LatencyMs,
        p99Ms: database.p99LatencyMs,
      },
      points: serializeUsageRollups(database.usageRollups),
    };
  });
};
