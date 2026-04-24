import { z } from 'zod';
import {
  resolveLocalDevUrl,
  validateNoPlaceholder,
  validatePrismaPoolerUrl,
  validateUpstashRedisUrl,
  validateProductionPublicUrl,
  validateProductionServiceUrl,
  validateRequiredTokenPair,
} from './shared.js';

const RawControlPlaneEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().min(1),
    QUEUE_REDIS_URL: z.string().min(1),
    SUPABASE_URL: z.string().url(),
    SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
    JWT_SECRET: z.string().min(32),
    COOKIE_SECRET: z.string().min(32),
    ENCRYPTION_KEY: z.string().min(10),
    INTERNAL_API_TOKEN: z.string().min(16),
    WEB_URL: z.string().url().optional(),
    APP_URL: z.string().url().optional(),
    CONTROL_API_URL: z.string().url().optional(),
    API_URL: z.string().url().optional(),
    CONTROL_API_LISTEN_HOST: z.string().default('0.0.0.0'),
    CONTROL_API_LISTEN_PORT: z.coerce.number().int().positive().optional(),
    PORT: z.coerce.number().int().positive().optional(),
    RUNTIME_AGENT_URL: z.string().url().default('http://127.0.0.1:4300'),
    RUNTIME_AGENT_TOKEN: z.string().min(16).optional(),
    DEMO_MODE: z.coerce.boolean().default(false),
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
    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    STRIPE_FREE_PLAN_PRICE_ID: z.string().optional(),
    STRIPE_USAGE_PLAN_PRICE_ID: z.string().optional(),
    STRIPE_FIXED_PLAN_PRICE_ID: z.string().optional(),
    ENABLE_ADMIN_DEBUG: z.coerce.boolean().default(false),
  })
  .superRefine((input, ctx) => {
    const webUrl = resolveLocalDevUrl(
      input.WEB_URL ?? input.APP_URL,
      'http://127.0.0.1:3000',
      input.NODE_ENV,
    );
    const controlApiUrl = resolveLocalDevUrl(
      input.CONTROL_API_URL ?? input.API_URL,
      'http://127.0.0.1:4000',
      input.NODE_ENV,
    );
    const runtimeAgentUrl = resolveLocalDevUrl(
      input.RUNTIME_AGENT_URL,
      'http://127.0.0.1:4300',
      input.NODE_ENV,
    );

    if (!webUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['WEB_URL'],
        message: 'WEB_URL or APP_URL must be provided.',
      });
    }

    if (!controlApiUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CONTROL_API_URL'],
        message: 'CONTROL_API_URL or API_URL must be provided.',
      });
    }

    validateRequiredTokenPair(input, ctx);

    validateNoPlaceholder('DATABASE_URL', input.DATABASE_URL, ctx);
    validatePrismaPoolerUrl('DATABASE_URL', input.DATABASE_URL, ctx);
    validateNoPlaceholder('QUEUE_REDIS_URL', input.QUEUE_REDIS_URL, ctx);
    validateUpstashRedisUrl('QUEUE_REDIS_URL', input.QUEUE_REDIS_URL, ctx);
    validateNoPlaceholder('SUPABASE_URL', input.SUPABASE_URL, ctx);
    validateNoPlaceholder('SUPABASE_PUBLISHABLE_KEY', input.SUPABASE_PUBLISHABLE_KEY, ctx);
    validateNoPlaceholder('JWT_SECRET', input.JWT_SECRET, ctx);
    validateNoPlaceholder('COOKIE_SECRET', input.COOKIE_SECRET, ctx);
    validateNoPlaceholder('ENCRYPTION_KEY', input.ENCRYPTION_KEY, ctx);
    validateNoPlaceholder('INTERNAL_API_TOKEN', input.INTERNAL_API_TOKEN, ctx);
    validateNoPlaceholder('RUNTIME_AGENT_TOKEN', input.RUNTIME_AGENT_TOKEN, ctx);
    validateNoPlaceholder('DOCKER_TLS_PROXY_IMAGE', input.DOCKER_TLS_PROXY_IMAGE, ctx);
    validateNoPlaceholder('REDIS_TLS_PEM_PATH', input.REDIS_TLS_PEM_PATH, ctx);
    validateNoPlaceholder('DATABASE_PUBLIC_HOST', input.DATABASE_PUBLIC_HOST, ctx);
    if (input.NODE_ENV === 'production') {
      validateNoPlaceholder('WEB_URL', webUrl, ctx);
      validateNoPlaceholder('CONTROL_API_URL', controlApiUrl, ctx);
      validateNoPlaceholder('RUNTIME_AGENT_URL', runtimeAgentUrl, ctx);
    }

    validateProductionPublicUrl('WEB_URL', webUrl, input.NODE_ENV, ctx);
    validateProductionPublicUrl('CONTROL_API_URL', controlApiUrl, input.NODE_ENV, ctx);
    validateProductionPublicUrl('SUPABASE_URL', input.SUPABASE_URL, input.NODE_ENV, ctx);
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
    WEB_URL: resolveLocalDevUrl(input.WEB_URL ?? input.APP_URL, 'http://127.0.0.1:3000', input.NODE_ENV)!,
    CONTROL_API_URL: resolveLocalDevUrl(
      input.CONTROL_API_URL ?? input.API_URL,
      'http://127.0.0.1:4000',
      input.NODE_ENV,
    )!,
    CONTROL_API_LISTEN_PORT:
      input.CONTROL_API_LISTEN_PORT ??
      input.PORT ??
      Number(
        new URL(
          resolveLocalDevUrl(
            input.CONTROL_API_URL ?? input.API_URL,
            'http://127.0.0.1:4000',
            input.NODE_ENV,
          )!,
        ).port || '4000',
      ),
    RUNTIME_AGENT_URL: resolveLocalDevUrl(input.RUNTIME_AGENT_URL, 'http://127.0.0.1:4300', input.NODE_ENV)!,
    RUNTIME_AGENT_TOKEN: input.RUNTIME_AGENT_TOKEN ?? input.INTERNAL_API_TOKEN,
  }));

export type ControlPlaneEnv = z.infer<typeof RawControlPlaneEnvSchema>;

export function parseControlPlaneEnv(input: NodeJS.ProcessEnv): ControlPlaneEnv {
  return RawControlPlaneEnvSchema.parse(input);
}
