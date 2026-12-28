import { Redis } from 'ioredis';
import { prisma, readControlPlaneBootstrapState } from '@jostrix/db';
import { env } from '../../env.js';
import { logger } from '../../lib/logger.js';
async function checkPostgres() {
    const startedAt = performance.now();
    try {
        await prisma.$queryRaw `SELECT 1`;
        return {
            ok: true,
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
        };
    }
    catch (error) {
        logger.warn({ err: error }, 'Readiness check failed');
        return {
            ok: false,
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
        };
    }
}
async function checkQueueRedis() {
    const startedAt = performance.now();
    const client = new Redis(env.QUEUE_REDIS_URL, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableReadyCheck: false,
        connectTimeout: 5_000,
    });
    client.on('error', () => {
        // Avoid unhandled event noise during readiness probes.
    });
    try {
        await client.connect();
        const response = await client.ping();
        return {
            ok: response === 'PONG',
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
        };
    }
    catch (error) {
        logger.warn({ err: error }, 'Readiness check failed');
        return {
            ok: false,
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
        };
    }
    finally {
        try {
            await client.quit();
        }
        catch {
            // Best-effort shutdown.
        }
    }
}
async function checkRuntimeDependency() {
    if (env.PROVISIONING_PROVIDER !== 'agent') {
        return {
            ok: true,
            mode: env.PROVISIONING_PROVIDER,
            skipped: true,
        };
    }
    const startedAt = performance.now();
    try {
        const response = await fetch(new URL('/ready', env.RUNTIME_AGENT_URL), {
            method: 'GET',
            headers: {
                'x-runtime-agent-token': env.RUNTIME_AGENT_TOKEN,
            },
            signal: AbortSignal.timeout(5_000),
        });
        const body = (await response.json().catch(() => null));
        return {
            ok: response.ok && body?.ready !== false,
            mode: env.PROVISIONING_PROVIDER,
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
            statusCode: response.status,
        };
    }
    catch (error) {
        logger.warn({ err: error }, 'Readiness check failed');
        return {
            ok: false,
            mode: env.PROVISIONING_PROVIDER,
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
        };
    }
}
async function checkControlPlaneBootstrap() {
    const startedAt = performance.now();
    try {
        const state = await readControlPlaneBootstrapState();
        return {
            ok: state.ready,
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
            details: state,
        };
    }
    catch (error) {
        logger.warn({ err: error }, 'Readiness check failed');
        return {
            ok: false,
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
        };
    }
}
export const systemRoutes = async (app) => {
    app.get('/health', { schema: { tags: ['system'], summary: 'Liveness check' } }, () => {
        return {
            ok: true,
            service: 'jostrix-control-api',
            version: env.JOSTRIX_VERSION,
            timestamp: new Date().toISOString(),
        };
    });
    app.get('/ready', { schema: { tags: ['system'], summary: 'Dependency readiness check' } }, async (_request, reply) => {
        const [postgres, queueRedis, runtime, bootstrap] = await Promise.all([
            checkPostgres(),
            checkQueueRedis(),
            checkRuntimeDependency(),
            checkControlPlaneBootstrap(),
        ]);
        const ready = postgres.ok && queueRedis.ok && runtime.ok && bootstrap.ok;
        return reply.status(ready ? 200 : 503).send({
            ready,
            service: 'jostrix-control-api',
            provisioningProvider: env.PROVISIONING_PROVIDER,
            timestamp: new Date().toISOString(),
            checks: {
                postgres,
                queueRedis,
                runtime,
                bootstrap,
            },
        });
    });
};
//# sourceMappingURL=routes.js.map