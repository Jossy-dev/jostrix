import { z } from 'zod';
import { usagePeriodStart } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { auditRequest } from '../../lib/audit.js';
import { serializeProject } from '../../lib/serializers.js';
import { uniqueSlug } from '../../lib/slugs.js';
const projectSchema = z.object({
    name: z.string().trim().min(2, 'Use at least 2 characters.').max(80, 'Use 80 characters or fewer.'),
    description: z.string().trim().max(280, 'Use 280 characters or fewer.').optional().nullable(),
});
const paramsSchema = z.object({ id: z.string().min(1) });
export const projectRoutes = async (app) => {
    app.get('/projects', { schema: { tags: ['projects'], summary: 'List projects in the active organization' } }, async (request) => {
        const auth = request.authorize('project:read');
        const projects = await prisma.project.findMany({
            where: {
                organizationId: auth.organizationId,
            },
            include: {
                _count: {
                    select: {
                        databases: { where: { deletedAt: null } },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
        return {
            items: projects.map(serializeProject),
        };
    });
    app.post('/projects', { schema: { tags: ['projects'], summary: 'Create a project' } }, async (request, reply) => {
        const auth = request.authorize('project:write');
        const input = projectSchema.parse(request.body);
        const slug = await uniqueSlug(input.name, 'project', async (candidate) => {
            const existing = await prisma.project.findUnique({
                where: { organizationId_slug: { organizationId: auth.organizationId, slug: candidate } },
                select: { id: true },
            });
            return existing !== null;
        });
        const project = await prisma.project.create({
            data: {
                organizationId: auth.organizationId,
                name: input.name,
                description: input.description ?? null,
                slug,
                environments: {
                    create: [{ name: 'Production', slug: 'production' }],
                },
            },
            include: {
                _count: {
                    select: { databases: true },
                },
            },
        });
        await auditRequest(request, {
            action: 'project.created',
            targetType: 'project',
            targetId: project.id,
            metadata: { name: project.name },
        });
        return reply.code(201).send({ project: serializeProject(project) });
    });
    app.patch('/projects/:id', { schema: { tags: ['projects'], summary: 'Rename a project' } }, async (request) => {
        const auth = request.authorize('project:write');
        const { id } = paramsSchema.parse(request.params);
        const { name } = projectSchema.pick({ name: true }).parse(request.body);
        const { count } = await prisma.project.updateMany({
            where: { id, organizationId: auth.organizationId },
            data: { name },
        });
        if (count === 0) {
            throw app.httpErrors.notFound('Project not found.');
        }
        await auditRequest(request, {
            action: 'project.renamed',
            targetType: 'project',
            targetId: id,
            metadata: { name },
        });
        return { id, name };
    });
    app.delete('/projects/:id', { schema: { tags: ['projects'], summary: 'Delete an empty project' } }, async (request, reply) => {
        const auth = request.authorize('project:write');
        const { id } = paramsSchema.parse(request.params);
        const project = await prisma.project.findFirst({
            where: { id, organizationId: auth.organizationId },
            select: { name: true, databases: { select: { deletedAt: true, usagePeriodStart: true } } },
        });
        if (!project) {
            throw app.httpErrors.notFound('Project not found.');
        }
        if (project.databases.some((database) => !database.deletedAt)) {
            throw app.httpErrors.conflict('Delete the databases in this project first.');
        }
        // Removing the project also removes its usage records, which would hand back this month's allowance.
        if (project.databases.some((database) => database.usagePeriodStart >= usagePeriodStart())) {
            throw app.httpErrors.conflict('This project had a database this month. You can delete it once the month is over.');
        }
        // The condition is repeated so that a database created in the meantime is never lost.
        const { count } = await prisma.project.deleteMany({
            where: { id, organizationId: auth.organizationId, databases: { none: { deletedAt: null } } },
        });
        if (count === 0) {
            throw app.httpErrors.conflict('Delete the databases in this project first.');
        }
        await auditRequest(request, {
            action: 'project.deleted',
            targetType: 'project',
            targetId: id,
            metadata: { name: project.name },
        });
        return reply.code(204).send();
    });
};
//# sourceMappingURL=routes.js.map