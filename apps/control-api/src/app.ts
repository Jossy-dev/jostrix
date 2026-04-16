import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import sensible from '@fastify/sensible';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { authRoutes } from './modules/auth/routes.js';
import { projectRoutes } from './modules/projects/routes.js';
import { databaseRoutes } from './modules/databases/routes.js';
import { apiKeyRoutes } from './modules/apikeys/routes.js';
import { billingRoutes } from './modules/billing/routes.js';
import { restRoutes } from './modules/rest/routes.js';
import { internalRoutes } from './modules/internal/routes.js';
import { systemRoutes } from './modules/system/routes.js';
import { env } from './env.js';
import { createRequestId } from './lib/utils.js';
import { logger } from './lib/logger.js';
import { authPlugin } from './plugins/auth.js';

export async function buildApp() {
  const app = Fastify({
    loggerInstance: logger,
    genReqId: createRequestId,
  });

  await app.register(cookie, {
    secret: env.COOKIE_SECRET,
    hook: 'onRequest',
  });
  await app.register(cors, {
    origin: env.WEB_URL,
    credentials: true,
  });
  await app.register(helmet, {
    contentSecurityPolicy: false,
  });
  await app.register(rateLimit, {
    global: true,
    max: 100,
    timeWindow: '1 minute',
  });
  await app.register(sensible);
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'JoStrix API',
        version: '0.1.0',
        description: 'Managed Redis/Valkey control plane and REST proxy API.',
      },
    },
  });
  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
  });
  await app.register(authPlugin);

  app.get('/', async () => ({
    service: 'jostrix-control-api',
    role: 'control-api',
    docs: '/docs',
    health: '/health',
  }));

  await app.register(systemRoutes);
  await app.register(authRoutes);
  await app.register(projectRoutes);
  await app.register(databaseRoutes);
  await app.register(apiKeyRoutes);
  await app.register(billingRoutes);
  await app.register(restRoutes);
  await app.register(internalRoutes);

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    const normalized = error as Error & { statusCode?: number };
    reply.status(normalized.statusCode ?? 500).send({
      error: normalized.name,
      message: normalized.message,
    });
  });

  return app;
}
