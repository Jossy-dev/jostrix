import { z } from 'zod';
import { DatabaseStatus, prisma } from '@jostrix/db';
import { env } from '../../env.js';
import { auditRequest } from '../../lib/audit.js';
import { buildDatabaseConnectionBundle } from '../../lib/database-connections.js';
import { runtimeProvider } from '../../lib/runtime-provider.js';
import { serializeDatabase, serializeUsageRollups } from '../../lib/serializers.js';
import { toIsoString } from '../../lib/utils.js';
import { buildCredentialRows, buildCredentialsResponse, createDatabase, generateSecrets, requestDatabaseDeletion, retryDatabase, } from './service.js';
const paramsSchema = z.object({ id: z.string().min(1) });
const createSchema = z.object({
    projectId: z.string().min(1),
    name: z.string().trim().min(2, 'Use at least 2 characters.').max(80, 'Use 80 characters or fewer.'),
    regionCode: z.string().min(2),
    engine: z.enum(['REDIS', 'VALKEY']).default('VALKEY'),
});
const usageHours = 48;
export const databaseRoutes = async (app) => {
    async function findOwnedDatabase(params, organizationId) {
        const { id } = paramsSchema.parse(params);
        const database = await prisma.database.findFirst({
            where: { id, organizationId, deletedAt: null },
        });
        if (!database) {
            throw app.httpErrors.notFound('Database not found.');
        }
        return database;
    }
    app.get('/databases', { schema: { tags: ['databases'], summary: 'List databases' } }, async (request) => {
        const auth = request.authorize('database:read');
        const databases = await prisma.database.findMany({
            where: { organizationId: auth.organizationId, deletedAt: null },
            include: { region: true, project: true },
            orderBy: { createdAt: 'desc' },
        });
        return { items: databases.map(serializeDatabase) };
    });
    app.post('/databases', { schema: { tags: ['databases'], summary: 'Create a database' } }, async (request, reply) => {
        const auth = request.authorize('database:write');
        const input = createSchema.parse(request.body);
        const { database, secrets } = await createDatabase({ ...input, organizationId: auth.organizationId });
        await auditRequest(request, {
            action: 'database.created',
            targetType: 'database',
            targetId: database.id,
            databaseId: database.id,
            metadata: { name: database.name, regionCode: input.regionCode, engine: input.engine },
        });
        return reply.code(201).send({
            database: serializeDatabase(database),
            credentials: buildCredentialsResponse(database, secrets),
        });
    });
    app.get('/databases/:id', { schema: { tags: ['databases'], summary: 'Get database details' } }, async (request) => {
        const auth = request.authorize('database:read');
        const { id } = paramsSchema.parse(request.params);
        const database = await prisma.database.findFirst({
            where: { id, organizationId: auth.organizationId, deletedAt: null },
            include: {
                region: true,
                project: true,
                credentials: { where: { revokedAt: null }, orderBy: { createdAt: 'desc' } },
                tasks: { orderBy: { createdAt: 'desc' }, take: 5 },
            },
        });
        if (!database) {
            throw app.httpErrors.notFound('Database not found.');
        }
        const password = database.credentials.find((item) => item.type === 'REDIS_PASSWORD');
        const token = database.credentials.find((item) => item.type === 'REST_TOKEN');
        const connections = buildDatabaseConnectionBundle(database, env.CONTROL_API_URL);
        return {
            database: {
                ...serializeDatabase(database),
                restUrl: connections.rest.url,
                connections,
                /** False when the database never started, so there is nothing to check or connect to. */
                hasStarted: database.lastProvisionedAt !== null,
                lastHealthCheckAt: toIsoString(database.lastHealthCheckAt),
                lastMeteredAt: toIsoString(database.lastMeteredAt),
                tokenPreview: token?.tokenPrefix ? `${token.tokenPrefix}••••${token.lastFour ?? ''}` : null,
                redisPasswordPreview: password?.lastFour ? `••••${password.lastFour}` : null,
                recentTasks: database.tasks.map((task) => ({
                    id: task.id,
                    type: task.type,
                    status: task.status,
                    createdAt: task.createdAt.toISOString(),
                    finishedAt: toIsoString(task.finishedAt),
                })),
            },
        };
    });
    app.delete('/databases/:id', { schema: { tags: ['databases'], summary: 'Delete a database' } }, async (request, reply) => {
        const auth = request.authorize('database:delete');
        const database = await findOwnedDatabase(request.params, auth.organizationId);
        if (database.status === DatabaseStatus.DELETING) {
            return reply.code(202).send({ queued: true });
        }
        await requestDatabaseDeletion(database);
        await auditRequest(request, {
            action: 'database.deletion_requested',
            targetType: 'database',
            targetId: database.id,
            databaseId: database.id,
        });
        return reply.code(202).send({ queued: true });
    });
    app.post('/databases/:id/retry', { schema: { tags: ['databases'], summary: 'Try again to create a database that failed' } }, async (request, reply) => {
        const auth = request.authorize('database:write');
        const database = await findOwnedDatabase(request.params, auth.organizationId);
        await retryDatabase(database);
        await auditRequest(request, {
            action: 'database.creation_retried',
            targetType: 'database',
            targetId: database.id,
            databaseId: database.id,
        });
        return reply.code(202).send({ queued: true });
    });
    app.post('/databases/:id/rotate-credentials', { schema: { tags: ['databases'], summary: 'Rotate database credentials' } }, async (request) => {
        const auth = request.authorize('database:write');
        const database = await findOwnedDatabase(request.params, auth.organizationId);
        if (database.status !== DatabaseStatus.READY) {
            throw app.httpErrors.conflict('Credentials can be rotated once the database is ready.');
        }
        const secrets = generateSecrets();
        await runtimeProvider.rotatePassword(database.id, secrets.redisPassword);
        await prisma.$transaction([
            prisma.databaseCredential.updateMany({
                where: { databaseId: database.id, revokedAt: null },
                data: { revokedAt: new Date() },
            }),
            prisma.databaseCredential.createMany({ data: buildCredentialRows(database.id, secrets) }),
        ]);
        await auditRequest(request, {
            action: 'database.credentials_rotated',
            targetType: 'database',
            targetId: database.id,
            databaseId: database.id,
        });
        return { credentials: buildCredentialsResponse(database, secrets) };
    });
    app.post('/databases/:id/health-check', { schema: { tags: ['databases'], summary: 'Run a runtime health check' } }, async (request) => {
        const auth = request.authorize('database:write');
        const database = await findOwnedDatabase(request.params, auth.organizationId);
        const health = await runtimeProvider.checkHealth(database.id);
        // Only a database that finished provisioning can move between ready and failed here.
        // Suspended or half-deleted databases must keep their status.
        const isSettled = database.lastProvisionedAt !== null &&
            (database.status === DatabaseStatus.READY || database.status === DatabaseStatus.FAILED);
        const status = isSettled ? (health.ok ? DatabaseStatus.READY : DatabaseStatus.FAILED) : database.status;
        await prisma.database.update({
            where: { id: database.id },
            data: { status, lastHealthCheckAt: new Date(health.checkedAt) },
        });
        return { health: { ...health, databaseStatus: status } };
    });
    app.get('/databases/:id/usage', { schema: { tags: ['databases'], summary: 'Get database usage and trend data' } }, async (request) => {
        const auth = request.authorize('database:read');
        const database = await findOwnedDatabase(request.params, auth.organizationId);
        const latest = await prisma.usageRollup.findMany({
            where: { databaseId: database.id, bucketSize: 'hour' },
            orderBy: { bucketStart: 'desc' },
            take: usageHours,
        });
        return {
            summary: {
                commands: database.commandCountMonth,
                bandwidthMb: database.bandwidthUsageMb,
                storageMb: database.storageUsageMb,
                p95Ms: database.p95LatencyMs,
                p99Ms: database.p99LatencyMs,
            },
            points: serializeUsageRollups(latest.reverse()),
        };
    });
};
//# sourceMappingURL=routes.js.map