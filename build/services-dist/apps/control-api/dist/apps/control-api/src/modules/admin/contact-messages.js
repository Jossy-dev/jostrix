import { z } from 'zod';
import { prisma } from '@jostrix/db';
import { auditRequest } from '../../lib/audit.js';
import { toIsoString } from '../../lib/utils.js';
import { adminPageSize, adminSchema, idSchema, listSchema } from './shared.js';
const updateSchema = z.object({ resolved: z.boolean() });
/** Messages from the public contact form. */
export const adminContactMessageRoutes = async (app) => {
    app.get('/admin/messages', adminSchema('List contact messages'), async (request) => {
        request.requireAdmin();
        const { search } = listSchema.parse(request.query);
        const contains = { contains: search, mode: 'insensitive' };
        const messages = await prisma.contactMessage.findMany({
            ...(search
                ? { where: { OR: [{ name: contains }, { email: contains }, { company: contains }, { message: contains }] } }
                : {}),
            // Messages that still need an answer come first.
            orderBy: [{ resolvedAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }],
            take: adminPageSize,
        });
        return {
            items: messages.map((message) => ({
                id: message.id,
                name: message.name,
                email: message.email,
                company: message.company,
                message: message.message,
                resolvedAt: toIsoString(message.resolvedAt),
                createdAt: message.createdAt.toISOString(),
            })),
        };
    });
    app.patch('/admin/messages/:id', adminSchema('Resolve or reopen a contact message'), async (request) => {
        request.requireAdmin();
        const { id } = idSchema.parse(request.params);
        const { resolved } = updateSchema.parse(request.body);
        const { count } = await prisma.contactMessage.updateMany({
            where: { id },
            data: { resolvedAt: resolved ? new Date() : null },
        });
        if (count === 0) {
            throw app.httpErrors.notFound('Message not found.');
        }
        return { id, resolved };
    });
    app.delete('/admin/messages/:id', adminSchema('Delete a contact message'), async (request, reply) => {
        request.requireAdmin();
        const { id } = idSchema.parse(request.params);
        const { count } = await prisma.contactMessage.deleteMany({ where: { id } });
        if (count === 0) {
            throw app.httpErrors.notFound('Message not found.');
        }
        await auditRequest(request, {
            action: 'admin.contact_message_deleted',
            targetType: 'contact_message',
            targetId: id,
        });
        return reply.code(204).send();
    });
};
//# sourceMappingURL=contact-messages.js.map