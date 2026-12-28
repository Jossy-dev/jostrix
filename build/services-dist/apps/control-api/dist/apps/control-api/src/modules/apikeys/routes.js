import { z } from 'zod';
import { prisma } from '@jostrix/db';
import { apiKeyScopes } from '@jostrix/config';
import { createSecret, sha256 } from '@jostrix/runtime';
import { auditRequest } from '../../lib/audit.js';
import { serializeApiKey } from '../../lib/serializers.js';
const apiKeySchema = z.object({
    name: z.string().trim().min(2, 'Use at least 2 characters.').max(64, 'Use 64 characters or fewer.'),
    scopes: z
        .array(z.enum(apiKeyScopes))
        .min(1, 'Choose at least one permission.'),
});
export const apiKeyRoutes = async (app) => {
    app.get('/api-keys', { schema: { tags: ['api-keys'], summary: 'List API keys' } }, async (request) => {
        const auth = request.authorize('apikey:write');
        const apiKeys = await prisma.aPIKey.findMany({
            where: {
                organizationId: auth.organizationId,
                revokedAt: null,
            },
            orderBy: { createdAt: 'desc' },
        });
        return {
            items: apiKeys.map(serializeApiKey),
        };
    });
    app.post('/api-keys', { schema: { tags: ['api-keys'], summary: 'Create an API key' } }, async (request, reply) => {
        const auth = request.authorize('apikey:write');
        const input = apiKeySchema.parse(request.body);
        const rawKey = createSecret('jxa', 20);
        const prefix = rawKey.slice(0, 12);
        const apiKey = await prisma.aPIKey.create({
            data: {
                organizationId: auth.organizationId,
                userId: auth.userId,
                name: input.name,
                prefix,
                secretHash: sha256(rawKey),
                scopes: input.scopes,
            },
        });
        await auditRequest(request, {
            action: 'apikey.created',
            targetType: 'apikey',
            targetId: apiKey.id,
            metadata: { name: apiKey.name },
        });
        return reply.code(201).send({
            apiKey: serializeApiKey(apiKey),
            secret: rawKey,
        });
    });
    app.delete('/api-keys/:id', { schema: { tags: ['api-keys'], summary: 'Revoke an API key' } }, async (request, reply) => {
        const auth = request.authorize('apikey:write');
        const params = z.object({ id: z.string() }).parse(request.params);
        const { count } = await prisma.aPIKey.updateMany({
            where: {
                id: params.id,
                organizationId: auth.organizationId,
                revokedAt: null,
            },
            data: { revokedAt: new Date() },
        });
        if (count === 0) {
            throw app.httpErrors.notFound('API key not found.');
        }
        await auditRequest(request, {
            action: 'apikey.revoked',
            targetType: 'apikey',
            targetId: params.id,
        });
        return reply.code(204).send();
    });
};
//# sourceMappingURL=routes.js.map