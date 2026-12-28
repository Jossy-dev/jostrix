import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import sensible from '@fastify/sensible';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import { env } from './env.js';
import { errorHandler } from './lib/error-handler.js';
import { logger } from './lib/logger.js';
import { createRequestId } from './lib/utils.js';
import { accountRoutes } from './modules/account/routes.js';
import { adminRoutes } from './modules/admin/routes.js';
import { apiKeyRoutes } from './modules/apikeys/routes.js';
import { auditRoutes } from './modules/audit/routes.js';
import { authRoutes } from './modules/auth/routes.js';
import { billingRoutes } from './modules/billing/routes.js';
import { contactRoutes } from './modules/contact/routes.js';
import { databaseRoutes } from './modules/databases/routes.js';
import { projectRoutes } from './modules/projects/routes.js';
import { restRoutes } from './modules/rest/routes.js';
import { systemRoutes } from './modules/system/routes.js';
import { usageRoutes } from './modules/usage/routes.js';
import { authPlugin } from './plugins/auth.js';
export async function buildApp() {
    const app = Fastify({
        loggerInstance: logger,
        genReqId: createRequestId,
        // Only believe X-Forwarded-For from our own reverse proxy, never from the internet.
        trustProxy: 'loopback, uniquelocal',
    });
    app.setErrorHandler(errorHandler);
    await app.register(cookie, { secret: env.COOKIE_SECRET, hook: 'onRequest' });
    await app.register(cors, { origin: new URL(env.WEB_URL).origin, credentials: true });
    await app.register(helmet, { contentSecurityPolicy: false });
    await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' });
    await app.register(sensible);
    await app.register(swagger, {
        openapi: {
            info: {
                title: 'JoStrix API',
                version: '0.1.0',
                description: 'Managed Redis/Valkey control plane and REST proxy API.',
            },
            servers: [{ url: env.CONTROL_API_URL }],
        },
    });
    await app.register(swaggerUi, {
        routePrefix: '/docs',
        uiConfig: { docExpansion: 'list', deepLinking: false },
    });
    await app.register(authPlugin);
    app.get('/', () => ({ service: 'jostrix-control-api', docs: '/docs', health: '/health' }));
    await app.register(systemRoutes);
    await app.register(authRoutes);
    await app.register(accountRoutes);
    await app.register(projectRoutes);
    await app.register(databaseRoutes);
    await app.register(usageRoutes);
    await app.register(auditRoutes);
    await app.register(apiKeyRoutes);
    await app.register(billingRoutes);
    await app.register(restRoutes);
    await app.register(contactRoutes);
    await app.register(adminRoutes);
    return app;
}
//# sourceMappingURL=app.js.map