import { access } from 'node:fs/promises';
import Fastify from 'fastify';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import helmet from '@fastify/helmet';
import sensible from '@fastify/sensible';
import { z } from 'zod';
import type {
  ExecuteRedisCommandInput,
  HealthCheckInput,
  ProvisionDatabaseInput,
  RotateCredentialsInput,
} from '@jostrix/runtime';
import { env } from './env.js';
import { logger } from './lib/logger.js';
import { provider } from './lib/provider.js';

const execFileAsync = promisify(execFile);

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
  tcpEnabled: z.boolean().optional(),
  tcpBindHost: z.string().optional(),
  tlsEnabled: z.boolean().optional(),
  tlsBindHost: z.string().optional(),
  tlsPortRange: z
    .object({
      start: z.number().int().positive(),
      end: z.number().int().positive(),
    })
    .optional(),
  tlsPemPath: z.string().optional(),
  tlsGatewayImage: z.string().optional(),
  gatewayStateDir: z.string().optional(),
});

const rotateCredentialSchema = z.object({
  databaseId: z.string().min(1),
  containerName: z.string().min(1).optional(),
  currentPassword: z.string().min(1),
  nextPassword: z.string().min(1),
});

const executeCommandSchema = z.object({
  databaseId: z.string().min(1),
  containerName: z.string().min(1).optional(),
  password: z.string().min(1),
  command: z.string().min(1),
  args: z.array(z.string()).default([]),
});

const healthCheckSchema = z.object({
  databaseId: z.string().min(1),
  containerName: z.string().min(1).optional(),
  password: z.string().min(1),
});

export async function buildApp() {
  const app = Fastify({
    loggerInstance: logger,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });
  await app.register(sensible);

  async function checkRuntimeHostReadiness() {
    if (env.RUNTIME_HOST_PROVIDER !== 'docker') {
      return {
        ready: true,
        runtimeHostProvider: env.RUNTIME_HOST_PROVIDER,
        skipped: true,
      };
    }

    const startedAt = performance.now();

    try {
      await execFileAsync(env.DOCKER_BINARY, ['network', 'inspect', env.DOCKER_NETWORK]);

      if (env.REDIS_TLS_ENABLED && env.REDIS_TLS_PEM_PATH) {
        await access(env.REDIS_TLS_PEM_PATH);
      }

      return {
        ready: true,
        runtimeHostProvider: env.RUNTIME_HOST_PROVIDER,
        dockerNetwork: env.DOCKER_NETWORK,
        redisTcpEnabled: env.REDIS_TCP_ENABLED,
        redisTlsEnabled: env.REDIS_TLS_ENABLED,
        durationMs: Number((performance.now() - startedAt).toFixed(2)),
      };
    } catch (error) {
      return {
        ready: false,
        runtimeHostProvider: env.RUNTIME_HOST_PROVIDER,
        dockerNetwork: env.DOCKER_NETWORK,
        durationMs: Number((performance.now() - startedAt).toFixed(2)),
        error: error instanceof Error ? error.message : 'Unknown Docker readiness error',
      };
    }
  }

  function withOptionalContainerName<T extends { databaseId: string; password: string }>(
    input: T,
    containerName?: string,
  ) {
    return {
      ...input,
      ...(containerName ? { containerName } : {}),
    };
  }

  function withOptionalRotateContainerName(
    input: { databaseId: string; currentPassword: string; nextPassword: string },
    containerName?: string,
  ) {
    return {
      ...input,
      ...(containerName ? { containerName } : {}),
    };
  }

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

  app.get('/ready', async (_request, reply) => {
    const readiness = await checkRuntimeHostReadiness();

    return reply.status(readiness.ready ? 200 : 503).send({
      ...readiness,
      service: 'jostrix-runtime-agent',
      timestamp: new Date().toISOString(),
    });
  });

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
    return provider.rotateCredentials(
      withOptionalRotateContainerName(
        {
          databaseId: params.databaseId,
          currentPassword: body.currentPassword,
          nextPassword: body.nextPassword,
        },
        body.containerName,
      ),
    );
  });

  app.post('/v1/databases/:databaseId/commands', async (request) => {
    const params = z.object({ databaseId: z.string().min(1) }).parse(request.params);
    const body = executeCommandSchema.partial({ databaseId: true }).parse(request.body) as Omit<
      ExecuteRedisCommandInput,
      'databaseId'
    >;

    return provider.executeCommand(
      withOptionalContainerName(
        {
          databaseId: params.databaseId,
          password: body.password,
          command: body.command,
          args: body.args,
        },
        body.containerName,
      ),
    );
  });

  app.post('/v1/databases/:databaseId/health-check', async (request) => {
    const params = z.object({ databaseId: z.string().min(1) }).parse(request.params);
    const body = healthCheckSchema.partial({ databaseId: true }).parse(request.body) as Omit<
      HealthCheckInput,
      'databaseId'
    >;

    return provider.checkHealth(
      withOptionalContainerName(
        {
          databaseId: params.databaseId,
          password: body.password,
        },
        body.containerName,
      ),
    );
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
