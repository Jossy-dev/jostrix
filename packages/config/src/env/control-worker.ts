import { z } from 'zod';
import {
  resolveLocalDevUrl,
  validateNoPlaceholder,
  validatePrismaPoolerUrl,
  validateUpstashRedisUrl,
  validateProductionServiceUrl,
  validateRequiredTokenPair,
} from './shared.js';

const ControlWorkerEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().min(1),
    QUEUE_REDIS_URL: z.string().min(1),
    ENCRYPTION_KEY: z.string().min(10),
    CONTROL_API_URL: z.string().url().optional(),
    RUNTIME_AGENT_URL: z.string().url().default('http://127.0.0.1:4300'),
    RUNTIME_AGENT_TOKEN: z.string().min(16).optional(),
    INTERNAL_API_TOKEN: z.string().min(16).optional(),
    PROVISIONING_PROVIDER: z.enum(['agent', 'docker', 'mock']).default('agent'),
    DOCKER_BINARY: z.string().default('docker'),
    DOCKER_NETWORK: z.string().default('jostrix_runtime'),
    DOCKER_RUNTIME_IMAGE: z.string().default('valkey/valkey:8.1.5-alpine'),
    DOCKER_TLS_PROXY_IMAGE: z.string().default('haproxy:3.1-alpine'),
    PROVISIONING_PORT_START: z.coerce.number().int().positive().default(6400),
    PROVISIONING_PORT_END: z.coerce.number().int().positive().default(6900),
    REDIS_TCP_ENABLED: z.coerce.boolean().default(false),
    REDIS_TCP_BIND_HOST: z.string().default('127.0.0.1'),
    REDIS_TLS_ENABLED: z.coerce.boolean().default(false),
    REDIS_TLS_BIND_HOST: z.string().default('0.0.0.0'),
    REDIS_TLS_PORT_START: z.coerce.number().int().positive().default(7400),
    REDIS_TLS_PORT_END: z.coerce.number().int().positive().default(7900),
    REDIS_TLS_PEM_PATH: z.string().optional(),
    RUNTIME_STATE_DIR: z.string().default('.jostrix-runtime'),
    DATABASE_PUBLIC_HOST: z.string().default('127.0.0.1'),
  })
  .superRefine((input, ctx) => {
    const controlApiUrl = resolveLocalDevUrl(
      input.CONTROL_API_URL,
      'http://127.0.0.1:4000',
      input.NODE_ENV,
    );
    const runtimeAgentUrl = resolveLocalDevUrl(
      input.RUNTIME_AGENT_URL,
      'http://127.0.0.1:4300',
      input.NODE_ENV,
    );

    validateRequiredTokenPair(input, ctx);

    validateNoPlaceholder('DATABASE_URL', input.DATABASE_URL, ctx);
    validatePrismaPoolerUrl('DATABASE_URL', input.DATABASE_URL, ctx);
    validateNoPlaceholder('QUEUE_REDIS_URL', input.QUEUE_REDIS_URL, ctx);
    validateUpstashRedisUrl('QUEUE_REDIS_URL', input.QUEUE_REDIS_URL, ctx);
    validateNoPlaceholder('ENCRYPTION_KEY', input.ENCRYPTION_KEY, ctx);
    validateNoPlaceholder('RUNTIME_AGENT_TOKEN', input.RUNTIME_AGENT_TOKEN, ctx);
    validateNoPlaceholder('INTERNAL_API_TOKEN', input.INTERNAL_API_TOKEN, ctx);
    validateNoPlaceholder('DOCKER_TLS_PROXY_IMAGE', input.DOCKER_TLS_PROXY_IMAGE, ctx);
    validateNoPlaceholder('REDIS_TLS_PEM_PATH', input.REDIS_TLS_PEM_PATH, ctx);
    validateNoPlaceholder('DATABASE_PUBLIC_HOST', input.DATABASE_PUBLIC_HOST, ctx);
    if (input.NODE_ENV === 'production') {
      validateNoPlaceholder('CONTROL_API_URL', controlApiUrl, ctx);
      validateNoPlaceholder('RUNTIME_AGENT_URL', runtimeAgentUrl, ctx);
    }

    validateProductionServiceUrl('CONTROL_API_URL', controlApiUrl, input.NODE_ENV, ctx);
    validateProductionServiceUrl('RUNTIME_AGENT_URL', runtimeAgentUrl, input.NODE_ENV, ctx);

    if (input.NODE_ENV === 'production' && input.PROVISIONING_PROVIDER === 'mock') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PROVISIONING_PROVIDER'],
        message: 'PROVISIONING_PROVIDER cannot be mock in production.',
      });
    }

    if (input.REDIS_TCP_ENABLED && !['127.0.0.1', '::1', '[::1]', 'localhost'].includes(input.REDIS_TCP_BIND_HOST)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['REDIS_TCP_BIND_HOST'],
        message: 'REDIS_TCP_BIND_HOST must stay loopback-only for private/dev TCP access.',
      });
    }

    if (input.REDIS_TLS_ENABLED && !input.REDIS_TLS_PEM_PATH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['REDIS_TLS_PEM_PATH'],
        message: 'REDIS_TLS_PEM_PATH must be provided when REDIS_TLS_ENABLED=true.',
      });
    }
  })
  .transform((input) => ({
    ...input,
    CONTROL_API_URL: resolveLocalDevUrl(input.CONTROL_API_URL, 'http://127.0.0.1:4000', input.NODE_ENV),
    RUNTIME_AGENT_URL: resolveLocalDevUrl(input.RUNTIME_AGENT_URL, 'http://127.0.0.1:4300', input.NODE_ENV)!,
    RUNTIME_AGENT_TOKEN: input.RUNTIME_AGENT_TOKEN ?? input.INTERNAL_API_TOKEN,
  }));

export type ControlWorkerEnv = z.infer<typeof ControlWorkerEnvSchema>;

export function parseControlWorkerEnv(input: NodeJS.ProcessEnv): ControlWorkerEnv {
  return ControlWorkerEnvSchema.parse(input);
}
