import Fastify from 'fastify';
import helmet from '@fastify/helmet';
import sensible from '@fastify/sensible';
import { z } from 'zod';
import type { ProvisionDatabaseInput, RotateCredentialsInput } from '@jostrix/runtime';
import { env } from './env.js';
import { logger } from './lib/logger.js';
import { provider } from './lib/provider.js';

const createDatabaseSchema = z.object({
  databaseId: z.string().min(1),
  slug: z.string().min(1),
  image: z.string().min(1),
  password: z.string().min(1),
  network: z.string().min(1),
  publicHost: z.string().min(1),
  portRange: z.object({
    start: z.number().int().positive(),
    end: z.number().int().positive(),
  }),
});

const rotateCredentialSchema = z.object({
  databaseId: z.string().min(1),
  containerName: z.string().min(1),
});

export async function buildApp() {
  const app = Fastify({
    loggerInstance: logger,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });
  await app.register(sensible);

  app.addHook('preHandler', async (request) => {
    if (!request.url.startsWith('/v1/')) {
      return;
    }

    const token = request.headers['x-runtime-agent-token'];
    if (token !== env.RUNTIME_AGENT_TOKEN) {
      throw app.httpErrors.unauthorized('Invalid runtime-agent token.');
    }
  });

  app.get('/health', async () => ({
    ok: true,
    service: 'jostrix-runtime-agent',
    runtimeHostProvider: env.RUNTIME_HOST_PROVIDER,
    timestamp: new Date().toISOString(),
  }));

  app.post('/v1/databases', async (request) => {
    const input = createDatabaseSchema.parse(request.body) as ProvisionDatabaseInput;
    return provider.createDatabase(input);
  });

  app.delete('/v1/databases/:databaseId', async (request, reply) => {
    const params = z.object({ databaseId: z.string().min(1) }).parse(request.params);
    await provider.deleteDatabase(params.databaseId);
    return reply.code(204).send();
  });

  app.get('/v1/databases/:databaseId/status', async (request) => {
    const params = z.object({ databaseId: z.string().min(1) }).parse(request.params);
    return {
      status: await provider.getStatus(params.databaseId),
    };
  });

  app.post('/v1/databases/:databaseId/rotate-credentials', async (request) => {
    const params = z.object({ databaseId: z.string().min(1) }).parse(request.params);
    const body = rotateCredentialSchema.partial({ databaseId: true }).parse(request.body) as Omit<
      RotateCredentialsInput,
      'databaseId'
    >;
    return provider.rotateCredentials({
      databaseId: params.databaseId,
      containerName: body.containerName,
    });
  });

  app.post('/v1/databases/:databaseId/snapshot', async (request) => {
    const params = z.object({ databaseId: z.string().min(1) }).parse(request.params);
    return provider.snapshot(params.databaseId);
  });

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
