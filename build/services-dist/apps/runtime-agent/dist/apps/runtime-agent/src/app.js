import { createHash, timingSafeEqual } from 'node:crypto';
import helmet from '@fastify/helmet';
import sensible from '@fastify/sensible';
import { RuntimeError } from '@jostrix/runtime';
import Fastify from 'fastify';
import { z, ZodError } from 'zod';
import { env } from './env.js';
import { logger } from './lib/logger.js';
import { dockerProvider, provider } from './lib/provider.js';
/** Ids end up in container and volume names, so only the characters that ids use are allowed. */
const databaseIdSchema = z.string().regex(/^[a-z0-9_-]{1,64}$/i);
const paramsSchema = z.object({ databaseId: databaseIdSchema });
const memorySchema = z.number().int().min(16).max(65_536);
const passwordSchema = z.string().min(16).max(256);
const createSchema = z.object({
    databaseId: databaseIdSchema,
    password: passwordSchema,
    memoryMb: memorySchema,
});
const commandSchema = z.object({
    command: z.string().regex(/^[a-z]{1,32}$/i),
    args: z.array(z.string()).max(99).default([]),
});
function tokensMatch(received, expected) {
    const digest = (value) => createHash('sha256').update(value).digest();
    return typeof received === 'string' && timingSafeEqual(digest(received), digest(expected));
}
/** Private HTTP API in front of Docker. It must never be reachable from the internet. */
export async function buildApp() {
    const app = Fastify({ loggerInstance: logger });
    await app.register(helmet, { contentSecurityPolicy: false });
    await app.register(sensible);
    app.addHook('onRequest', async (request) => {
        const isProbe = request.url === '/health' || request.url === '/ready';
        if (!isProbe && !tokensMatch(request.headers['x-runtime-agent-token'], env.RUNTIME_AGENT_TOKEN)) {
            throw app.httpErrors.unauthorized('Invalid runtime-agent token.');
        }
    });
    app.setErrorHandler((error, request, reply) => {
        if (error instanceof ZodError) {
            return reply.status(400).send({ message: error.issues[0]?.message ?? 'Invalid request.' });
        }
        const statusCode = error.statusCode ?? 500;
        if (statusCode >= 500) {
            request.log.error({ err: error }, 'Request failed');
        }
        return reply.status(statusCode).send({
            code: error instanceof RuntimeError ? error.code : undefined,
            message: error instanceof RuntimeError || statusCode < 500
                ? error.message
                : 'The runtime host could not complete the request.',
        });
    });
    app.get('/health', () => ({ ok: true, service: 'jostrix-runtime-agent' }));
    app.get('/ready', async (request, reply) => {
        try {
            await dockerProvider?.checkReadiness();
            return { ready: true, runtimeHostProvider: env.RUNTIME_HOST_PROVIDER };
        }
        catch (error) {
            request.log.warn({ err: error }, 'Docker is not ready');
            return reply.status(503).send({ ready: false, runtimeHostProvider: env.RUNTIME_HOST_PROVIDER });
        }
    });
    app.post('/v1/databases', (request) => provider.createDatabase(createSchema.parse(request.body)));
    app.delete('/v1/databases/:databaseId', async (request, reply) => {
        const { databaseId } = paramsSchema.parse(request.params);
        await provider.deleteDatabase(databaseId);
        return reply.code(204).send();
    });
    app.put('/v1/databases/:databaseId/password', async (request, reply) => {
        const { databaseId } = paramsSchema.parse(request.params);
        const { password } = z.object({ password: passwordSchema }).parse(request.body);
        await provider.rotatePassword(databaseId, password);
        return reply.code(204).send();
    });
    app.put('/v1/databases/:databaseId/access', async (request, reply) => {
        const { databaseId } = paramsSchema.parse(request.params);
        const { enabled } = z.object({ enabled: z.boolean() }).parse(request.body);
        await provider.setAccess(databaseId, enabled);
        return reply.code(204).send();
    });
    app.put('/v1/databases/:databaseId/size', async (request, reply) => {
        const { databaseId } = paramsSchema.parse(request.params);
        const { memoryMb } = z.object({ memoryMb: memorySchema }).parse(request.body);
        await provider.resizeDatabase(databaseId, memoryMb);
        return reply.code(204).send();
    });
    app.post('/v1/databases/:databaseId/commands', (request) => {
        const { databaseId } = paramsSchema.parse(request.params);
        return provider.executeCommand({ databaseId, ...commandSchema.parse(request.body) });
    });
    app.get('/v1/databases/:databaseId/health', (request) => provider.checkHealth(paramsSchema.parse(request.params).databaseId));
    app.get('/v1/databases/:databaseId/status', async (request) => ({
        status: await provider.getStatus(paramsSchema.parse(request.params).databaseId),
    }));
    app.get('/v1/databases/:databaseId/stats', (request) => provider.getStats(paramsSchema.parse(request.params).databaseId));
    /** Called by the certificate renewal job on the host. */
    app.post('/v1/certificates/reload', async () => dockerProvider ? dockerProvider.reloadCertificates() : { reloaded: 0, failed: 0 });
    app.addHook('onClose', () => dockerProvider?.close());
    return app;
}
//# sourceMappingURL=app.js.map