import { z } from 'zod';

const RawControlPlaneEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().min(1),
    QUEUE_REDIS_URL: z.string().min(1),
    SUPABASE_URL: z.string().url(),
    SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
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
    PROVISIONING_PORT_START: z.coerce.number().int().positive().default(6400),
    PROVISIONING_PORT_END: z.coerce.number().int().positive().default(6900),
    DATABASE_PUBLIC_HOST: z.string().default('127.0.0.1'),
    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    STRIPE_FREE_PLAN_PRICE_ID: z.string().optional(),
    STRIPE_USAGE_PLAN_PRICE_ID: z.string().optional(),
    STRIPE_FIXED_PLAN_PRICE_ID: z.string().optional(),
    ENABLE_ADMIN_DEBUG: z.coerce.boolean().default(false),
  })
  .superRefine((input, ctx) => {
    if (!input.WEB_URL && !input.APP_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['WEB_URL'],
        message: 'WEB_URL or APP_URL must be provided.',
      });
    }

    if (!input.CONTROL_API_URL && !input.API_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CONTROL_API_URL'],
        message: 'CONTROL_API_URL or API_URL must be provided.',
      });
    }
  })
  .transform((input) => ({
    ...input,
    WEB_URL: input.WEB_URL ?? input.APP_URL!,
    CONTROL_API_URL: input.CONTROL_API_URL ?? input.API_URL!,
    CONTROL_API_LISTEN_PORT:
      input.CONTROL_API_LISTEN_PORT ??
      input.PORT ??
      Number(new URL(input.CONTROL_API_URL ?? input.API_URL!).port || '4000'),
    RUNTIME_AGENT_TOKEN: input.RUNTIME_AGENT_TOKEN ?? input.INTERNAL_API_TOKEN,
  }));

export type ControlPlaneEnv = z.infer<typeof RawControlPlaneEnvSchema>;

export function parseControlPlaneEnv(input: NodeJS.ProcessEnv): ControlPlaneEnv {
  return RawControlPlaneEnvSchema.parse(input);
}
