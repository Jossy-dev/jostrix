import { z } from 'zod';
import { resolvePlan, scopesAllow, validateRedisCommand } from '@jostrix/config';
import { prisma } from '@jostrix/db';
import { sha256 } from '@jostrix/runtime';
import { RateLimiter } from '../../lib/rate-limiter.js';
import { runtimeProvider } from '../../lib/runtime-provider.js';
const paramsSchema = z.object({ databaseId: z.string().min(1), command: z.string().min(1) });
const bodySchema = z.object({ args: z.array(z.string()).max(99).default([]) });
export const restRoutes = async (app) => {
    const limiter = new RateLimiter();
    app.post('/rest/:databaseId/:command', {
        schema: { tags: ['rest'], summary: 'Execute a safe Redis command through the REST proxy' },
        // Valid traffic is limited per database below. This only bounds floods from one address.
        config: { rateLimit: { max: 1_000, timeWindow: '1 second' } },
    }, async (request, reply) => {
        const { databaseId, command } = paramsSchema.parse(request.params);
        const { args } = bodySchema.parse(request.body ?? {});
        const validation = validateRedisCommand(command, args);
        if (!validation.ok) {
            throw app.httpErrors.badRequest(validation.reason);
        }
        const database = await prisma.database.findFirst({
            where: { id: databaseId, deletedAt: null },
            select: {
                id: true,
                organizationId: true,
                planKey: true,
                status: true,
                suspensionReason: true,
                credentials: {
                    where: { type: 'REST_TOKEN', revokedAt: null },
                    select: { tokenHash: true },
                },
            },
        });
        const bearer = request.headers.authorization?.replace(/^Bearer /, '');
        const tokenHash = bearer ? sha256(bearer) : null;
        const hasDatabaseToken = Boolean(tokenHash && database?.credentials.some((credential) => credential.tokenHash === tokenHash));
        if (!hasDatabaseToken) {
            const auth = request.auth;
            request.assertCsrf();
            const mayWrite = !auth?.scopes || scopesAllow(auth.scopes, 'database:write');
            // Unknown databases get the same answer, so ids cannot be probed.
            if (!database || auth?.organizationId !== database.organizationId || !mayWrite) {
                throw app.httpErrors.unauthorized('A valid REST token for this database is required.');
            }
        }
        if (database?.status === 'PAUSED') {
            throw database.suspensionReason === 'QUOTA'
                ? app.httpErrors.paymentRequired('This workspace has used its monthly allowance. Databases are paused until it resets or the plan changes.')
                : app.httpErrors.forbidden('This database has been suspended. Contact us for help.');
        }
        if (database?.status !== 'READY') {
            throw app.httpErrors.conflict('This database is not ready yet.');
        }
        const plan = resolvePlan(database.planKey);
        if (!limiter.tryAcquire(database.id, plan.restRps)) {
            throw app.httpErrors.tooManyRequests(`The ${plan.name} plan allows ${plan.restRps} REST requests per second.`);
        }
        // Usage is metered from the database itself, which also covers native Redis clients.
        const { result, durationMs } = await runtimeProvider.executeCommand({
            databaseId: database.id,
            command: validation.command,
            args,
        });
        reply.header('x-jostrix-latency-ms', durationMs.toFixed(2));
        return { result, command: validation.command, durationMs };
    });
};
//# sourceMappingURL=routes.js.map