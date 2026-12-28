import { z } from 'zod';
import { databaseMemoryFor, planCatalog, resolvePlan, usagePeriodStart } from '@jostrix/config';
import { DatabaseStatus, prisma } from '@jostrix/db';
import { env } from '../../env.js';
import { auditRequest } from '../../lib/audit.js';
import { runtimeProvider } from '../../lib/runtime-provider.js';
import { serializeDatabase } from '../../lib/serializers.js';
import { toIsoString } from '../../lib/utils.js';
import { requestDatabaseDeletion } from '../databases/service.js';
import { adminContactMessageRoutes } from './contact-messages.js';
import { adminPageSize, adminSchema, idSchema, listSchema } from './shared.js';
const planSchema = z.object({
    planKey: z.enum(Object.keys(planCatalog)),
});
const userSchema = z.object({ disabled: z.boolean() });
/** Service-wide management. Every route requires an address listed in ADMIN_EMAILS. */
export const adminRoutes = async (app) => {
    await app.register(adminContactMessageRoutes);
    async function findDatabase(params) {
        const { id } = idSchema.parse(params);
        const database = await prisma.database.findFirst({ where: { id, deletedAt: null } });
        if (!database) {
            throw app.httpErrors.notFound('Database not found.');
        }
        return database;
    }
    app.get('/admin/overview', adminSchema('Service overview'), async (request) => {
        request.requireAdmin();
        const [users, organizations, byStatus, usage, hosts, failedTasks, openMessages] = await Promise.all([
            prisma.user.count(),
            prisma.organization.count(),
            prisma.database.groupBy({ by: ['status'], where: { deletedAt: null }, _count: true }),
            prisma.database.aggregate({
                where: { usagePeriodStart: { gte: usagePeriodStart() } },
                _sum: { commandCountMonth: true, bandwidthUsageMb: true },
            }),
            prisma.deploymentHost.findMany({
                where: { isActive: true },
                include: { databases: { where: { deletedAt: null }, select: { memoryMb: true, storageUsageMb: true } } },
            }),
            prisma.provisioningTask.findMany({
                where: { status: 'FAILED' },
                orderBy: { createdAt: 'desc' },
                take: 10,
                include: { database: { select: { name: true, organization: { select: { name: true } } } } },
            }),
            prisma.contactMessage.count({ where: { resolvedAt: null } }),
        ]);
        return {
            users,
            organizations,
            openMessages,
            databases: {
                total: byStatus.reduce((sum, group) => sum + group._count, 0),
                byStatus: Object.fromEntries(byStatus.map((group) => [group.status, group._count])),
            },
            usage: {
                commands: usage._sum.commandCountMonth ?? 0,
                bandwidthMb: usage._sum.bandwidthUsageMb ?? 0,
            },
            hosts: hosts.map((host) => ({
                id: host.id,
                name: host.name,
                capacityMb: host.capacityMb,
                allocatedMb: host.databases.reduce((sum, database) => sum + database.memoryMb, 0),
                usedMb: host.databases.reduce((sum, database) => sum + database.storageUsageMb, 0),
                databases: host.databases.length,
            })),
            failedTasks: failedTasks.map((task) => ({
                id: task.id,
                type: task.type,
                databaseName: task.database.name,
                organizationName: task.database.organization.name,
                errorMessage: task.errorMessage,
                createdAt: task.createdAt.toISOString(),
            })),
        };
    });
    app.get('/admin/organizations', adminSchema('List workspaces'), async (request) => {
        request.requireAdmin();
        const { search } = listSchema.parse(request.query);
        const contains = { contains: search, mode: 'insensitive' };
        const organizations = await prisma.organization.findMany({
            ...(search
                ? {
                    where: {
                        OR: [{ name: contains }, { slug: contains }, { memberships: { some: { user: { email: contains } } } }],
                    },
                }
                : {}),
            orderBy: { createdAt: 'desc' },
            take: adminPageSize,
            include: {
                billingAccount: true,
                memberships: { where: { role: 'OWNER' }, take: 1, include: { user: true } },
                databases: {
                    where: { OR: [{ deletedAt: null }, { usagePeriodStart: { gte: usagePeriodStart() } }] },
                    select: { deletedAt: true, commandCountMonth: true, bandwidthUsageMb: true, storageUsageMb: true },
                },
            },
        });
        return {
            items: organizations.map(({ databases, ...organization }) => {
                const active = databases.filter((database) => !database.deletedAt);
                const plan = resolvePlan(organization.billingAccount?.planKey);
                return {
                    id: organization.id,
                    name: organization.name,
                    ownerEmail: organization.memberships[0]?.user.email ?? null,
                    planKey: plan.key,
                    commandLimit: plan.monthlyCommands,
                    databaseCount: active.length,
                    commands: databases.reduce((sum, item) => sum + item.commandCountMonth, 0),
                    bandwidthMb: databases.reduce((sum, item) => sum + item.bandwidthUsageMb, 0),
                    storageMb: active.reduce((sum, item) => sum + item.storageUsageMb, 0),
                    createdAt: organization.createdAt.toISOString(),
                };
            }),
        };
    });
    app.patch('/admin/organizations/:id', adminSchema('Change the plan of a workspace'), async (request) => {
        request.requireAdmin();
        const { id } = idSchema.parse(request.params);
        const { planKey } = planSchema.parse(request.body);
        const plan = planCatalog[planKey];
        const previousPlanKey = await prisma.$transaction(async (tx) => {
            const account = await tx.billingAccount.findUnique({ where: { organizationId: id } });
            if (!account) {
                throw app.httpErrors.notFound('Workspace not found.');
            }
            // The worker resizes existing databases to the new plan, so the memory must be available.
            const databases = await tx.database.findMany({
                where: { organizationId: id, deletedAt: null },
                include: { host: { include: { databases: { where: { deletedAt: null }, select: { memoryMb: true } } } } },
            });
            for (const host of new Map(databases.map(({ host }) => [host?.id, host])).values()) {
                if (!host) {
                    continue;
                }
                const allocated = host.databases.reduce((sum, database) => sum + database.memoryMb, 0);
                const memoryMb = databaseMemoryFor(plan, host.capacityMb);
                const growth = databases
                    .filter((database) => database.hostId === host.id)
                    .reduce((sum, database) => sum + memoryMb - database.memoryMb, 0);
                if (growth > 0 && allocated + growth > host.capacityMb) {
                    throw app.httpErrors.conflict(`${host.name} has ${host.capacityMb - allocated} MB free, but this change needs ${growth} MB.`);
                }
            }
            await tx.billingAccount.update({ where: { organizationId: id }, data: { planKey } });
            return account.planKey;
        });
        await auditRequest(request, {
            organizationId: id,
            action: 'admin.plan_changed',
            targetType: 'organization',
            targetId: id,
            metadata: { from: previousPlanKey, to: planKey },
        });
        return { id, planKey };
    });
    app.get('/admin/databases', adminSchema('List databases of every workspace'), async (request) => {
        request.requireAdmin();
        const { search } = listSchema.parse(request.query);
        const contains = { contains: search, mode: 'insensitive' };
        const databases = await prisma.database.findMany({
            where: {
                deletedAt: null,
                ...(search ? { OR: [{ id: search }, { name: contains }, { organization: { name: contains } }] } : {}),
            },
            include: { region: true, project: true, organization: true, host: true },
            orderBy: { createdAt: 'desc' },
            take: adminPageSize,
        });
        return {
            items: databases.map((database) => ({
                ...serializeDatabase(database),
                organizationId: database.organizationId,
                organizationName: database.organization.name,
                hostName: database.host?.name ?? null,
                planKey: database.planKey,
                lastMeteredAt: toIsoString(database.lastMeteredAt),
            })),
        };
    });
    app.post('/admin/databases/:id/suspend', adminSchema('Block access to a database'), async (request) => {
        request.requireAdmin();
        const database = await findDatabase(request.params);
        if (database.status !== DatabaseStatus.READY && database.status !== DatabaseStatus.PAUSED) {
            throw app.httpErrors.conflict('Only a running database can be suspended.');
        }
        await runtimeProvider.setAccess(database.id, false);
        await prisma.database.update({
            where: { id: database.id },
            data: { status: 'PAUSED', suspensionReason: 'ADMIN' },
        });
        await auditRequest(request, {
            organizationId: database.organizationId,
            action: 'admin.database_suspended',
            targetType: 'database',
            targetId: database.id,
            databaseId: database.id,
        });
        return { id: database.id, status: 'PAUSED' };
    });
    app.post('/admin/databases/:id/resume', adminSchema('Restore access to a database'), async (request) => {
        request.requireAdmin();
        const database = await findDatabase(request.params);
        if (database.status !== DatabaseStatus.PAUSED) {
            throw app.httpErrors.conflict('This database is not suspended.');
        }
        await runtimeProvider.setAccess(database.id, true);
        await prisma.database.update({
            where: { id: database.id },
            data: { status: 'READY', suspensionReason: null },
        });
        await auditRequest(request, {
            organizationId: database.organizationId,
            action: 'admin.database_resumed',
            targetType: 'database',
            targetId: database.id,
            databaseId: database.id,
        });
        return { id: database.id, status: 'READY' };
    });
    app.delete('/admin/databases/:id', adminSchema('Delete a database'), async (request, reply) => {
        request.requireAdmin();
        const database = await findDatabase(request.params);
        if (database.status !== DatabaseStatus.DELETING) {
            await requestDatabaseDeletion(database);
            await auditRequest(request, {
                organizationId: database.organizationId,
                action: 'admin.database_deleted',
                targetType: 'database',
                targetId: database.id,
                databaseId: database.id,
            });
        }
        return reply.code(202).send({ queued: true });
    });
    app.get('/admin/users', adminSchema('List users'), async (request) => {
        request.requireAdmin();
        const { search } = listSchema.parse(request.query);
        const contains = { contains: search, mode: 'insensitive' };
        const users = await prisma.user.findMany({
            ...(search ? { where: { OR: [{ email: contains }, { name: contains }] } } : {}),
            include: { memberships: { include: { organization: true }, take: 1 } },
            orderBy: { createdAt: 'desc' },
            take: adminPageSize,
        });
        return {
            items: users.map((user) => ({
                id: user.id,
                email: user.email,
                name: user.name,
                emailVerified: user.emailVerifiedAt !== null,
                isAdmin: env.ADMIN_EMAILS.includes(user.emailNormalized),
                disabled: user.disabledAt !== null,
                organizationName: user.memberships[0]?.organization.name ?? null,
                lastLoginAt: toIsoString(user.lastLoginAt),
                createdAt: user.createdAt.toISOString(),
            })),
        };
    });
    app.patch('/admin/users/:id', adminSchema('Disable or enable a user'), async (request) => {
        request.requireAdmin();
        const { id } = idSchema.parse(request.params);
        const { disabled } = userSchema.parse(request.body);
        const user = await prisma.user.findUnique({ where: { id }, include: { memberships: { take: 1 } } });
        if (!user) {
            throw app.httpErrors.notFound('User not found.');
        }
        if (disabled && env.ADMIN_EMAILS.includes(user.emailNormalized)) {
            throw app.httpErrors.conflict('Administrators cannot be disabled. Remove them from ADMIN_EMAILS first.');
        }
        await prisma.user.update({ where: { id }, data: { disabledAt: disabled ? new Date() : null } });
        const organizationId = user.memberships[0]?.organizationId;
        await auditRequest(request, {
            ...(organizationId ? { organizationId } : {}),
            action: disabled ? 'admin.user_disabled' : 'admin.user_enabled',
            targetType: 'user',
            targetId: id,
        });
        return { id, disabled };
    });
};
//# sourceMappingURL=routes.js.map