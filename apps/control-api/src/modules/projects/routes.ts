import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '@jostrix/db';
import { hasPermission } from '@jostrix/config';
import { writeAuditLog } from '../../lib/audit.js';
import { serializeProject } from '../../lib/serializers.js';
import { slugify } from '../../lib/utils.js';

const projectSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(280).optional().nullable(),
});

export const projectRoutes: FastifyPluginAsync = async (app) => {
  app.get('/projects', { schema: { tags: ['projects'], summary: 'List projects in the active organization' } }, async (request) => {
    const auth = await request.requireAuth();
    const projects = await prisma.project.findMany({
      where: {
        organizationId: auth.organizationId,
      },
      include: {
        _count: {
          select: {
            databases: true,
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
    const auth = await request.requireAuth();
    request.assertCsrf();

    if (!hasPermission(auth.role, 'project:write')) {
      throw app.httpErrors.forbidden('You do not have permission to create projects.');
    }

    const input = projectSchema.parse(request.body);
    const baseSlug = slugify(input.name);
    const existingCount = await prisma.project.count({
      where: {
        organizationId: auth.organizationId,
        slug: { startsWith: baseSlug },
      },
    });

    const project = await prisma.project.create({
      data: {
        organizationId: auth.organizationId,
        name: input.name,
        description: input.description ?? null,
        slug: existingCount === 0 ? baseSlug : `${baseSlug}-${existingCount + 1}`,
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

    await writeAuditLog({
      organizationId: auth.organizationId,
      actorUserId: auth.userId,
      action: 'project.created',
      targetType: 'project',
      targetId: project.id,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
      metadata: { name: project.name },
    });

    return reply.code(201).send({ project: serializeProject(project) });
  });
};
