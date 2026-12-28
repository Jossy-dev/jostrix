import { z } from 'zod';
import {
  booleanFlag,
  resolveLocalDevUrl,
  validateNoPlaceholder,
  validateProductionServiceUrl,
  validateRequiredTokenPair,
} from './shared.js';

const RuntimeAgentEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    RUNTIME_AGENT_URL: z.string().url().default('http://127.0.0.1:4300'),
    RUNTIME_AGENT_TOKEN: z.string().min(16).optional(),
    INTERNAL_API_TOKEN: z.string().min(16).optional(),
    RUNTIME_AGENT_LISTEN_HOST: z.string().default('0.0.0.0'),
    RUNTIME_AGENT_LISTEN_PORT: z.coerce.number().int().positive().optional(),
    PORT: z.coerce.number().int().positive().optional(),
    RUNTIME_HOST_PROVIDER: z.enum(['docker', 'mock']).default('mock'),
    DOCKER_BINARY: z.string().default('docker'),
    DOCKER_NETWORK: z.string().default('jostrix_runtime'),
    DOCKER_RUNTIME_IMAGE: z.string().default('valkey/valkey:8.1.5-alpine'),
    DOCKER_CONNECT_VIA: z.enum(['network', 'published']).default('published'),
    DOCKER_CGROUP_PARENT: z.string().optional(),
    RUNTIME_ADMIN_SECRET: z.string().min(32).optional(),
    DATABASE_PUBLIC_HOST: z.string().min(1).default('127.0.0.1'),
    REDIS_BIND_HOST: z.string().default('127.0.0.1'),
    REDIS_PORT_START: z.coerce.number().int().min(1024).max(65535).default(7400),
    REDIS_PORT_END: z.coerce.number().int().min(1024).max(65535).default(7900),
    REDIS_TLS_ENABLED: booleanFlag(false),
    REDIS_TLS_CERT_DIR: z.string().optional(),
  })
  .superRefine((input, ctx) => {
    const runtimeAgentUrl = resolveLocalDevUrl(
      input.RUNTIME_AGENT_URL,
      'http://127.0.0.1:4300',
      input.NODE_ENV,
    );

    validateRequiredTokenPair(input, ctx);

    validateNoPlaceholder('RUNTIME_AGENT_TOKEN', input.RUNTIME_AGENT_TOKEN, ctx);
    validateNoPlaceholder('INTERNAL_API_TOKEN', input.INTERNAL_API_TOKEN, ctx);
    validateNoPlaceholder('DOCKER_NETWORK', input.DOCKER_NETWORK, ctx);
    validateNoPlaceholder('DOCKER_RUNTIME_IMAGE', input.DOCKER_RUNTIME_IMAGE, ctx);
    validateNoPlaceholder('DATABASE_PUBLIC_HOST', input.DATABASE_PUBLIC_HOST, ctx);
    if (input.NODE_ENV === 'production') {
      validateNoPlaceholder('RUNTIME_AGENT_URL', runtimeAgentUrl, ctx);
    }

    validateProductionServiceUrl('RUNTIME_AGENT_URL', runtimeAgentUrl, input.NODE_ENV, ctx);

    const isLoopbackBind = ['127.0.0.1', '::1', 'localhost'].includes(input.REDIS_BIND_HOST);
    if (!input.REDIS_TLS_ENABLED && !isLoopbackBind) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['REDIS_BIND_HOST'],
        message: 'REDIS_BIND_HOST must stay loopback-only unless REDIS_TLS_ENABLED=true.',
      });
    }

    if (input.REDIS_TLS_ENABLED && !input.REDIS_TLS_CERT_DIR) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['REDIS_TLS_CERT_DIR'],
        message: 'REDIS_TLS_CERT_DIR must be provided when REDIS_TLS_ENABLED=true.',
      });
    }

    if (input.REDIS_PORT_END < input.REDIS_PORT_START) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['REDIS_PORT_END'],
        message: 'REDIS_PORT_END must be greater than or equal to REDIS_PORT_START.',
      });
    }

    if (input.NODE_ENV === 'production' && !input.RUNTIME_ADMIN_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RUNTIME_ADMIN_SECRET'],
        message: 'RUNTIME_ADMIN_SECRET must be set in production.',
      });
    }

    if (input.NODE_ENV === 'production' && input.RUNTIME_HOST_PROVIDER === 'mock') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RUNTIME_HOST_PROVIDER'],
        message: 'RUNTIME_HOST_PROVIDER cannot be mock in production.',
      });
    }
  })
  .transform((input) => ({
    ...input,
    RUNTIME_AGENT_URL: resolveLocalDevUrl(input.RUNTIME_AGENT_URL, 'http://127.0.0.1:4300', input.NODE_ENV)!,
    RUNTIME_AGENT_LISTEN_PORT:
      input.RUNTIME_AGENT_LISTEN_PORT ??
      input.PORT ??
      Number(
        new URL(resolveLocalDevUrl(input.RUNTIME_AGENT_URL, 'http://127.0.0.1:4300', input.NODE_ENV)!).port ||
          '4300',
      ),
    RUNTIME_AGENT_TOKEN: (input.RUNTIME_AGENT_TOKEN ?? input.INTERNAL_API_TOKEN)!,
    RUNTIME_ADMIN_SECRET:
      input.RUNTIME_ADMIN_SECRET ?? (input.RUNTIME_AGENT_TOKEN ?? input.INTERNAL_API_TOKEN)!,
  }));

export type RuntimeAgentEnv = z.infer<typeof RuntimeAgentEnvSchema>;

export function parseRuntimeAgentEnv(input: NodeJS.ProcessEnv): RuntimeAgentEnv {
  return RuntimeAgentEnvSchema.parse(input);
}
