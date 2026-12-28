import { z } from 'zod';
import {
  emailList,
  resolveLocalDevUrl,
  validateNoPlaceholder,
  validatePrismaPoolerUrl,
  validateUpstashRedisUrl,
  validateProductionPublicUrl,
  validateProductionServiceUrl,
  validateRequiredTokenPair,
} from './shared.js';

// Published by Cloudflare for development. The check always passes with these keys.
const turnstileTestKeys = {
  siteKey: '1x00000000000000000000AA',
  secretKey: '1x0000000000000000000000000000000AA',
};
const turnstileTestKeyPattern = /^[123]x0{10}/;

function resolveTurnstileKeys(siteKey: string | undefined, secretKey: string | undefined, nodeEnv: string) {
  if (siteKey && secretKey) {
    return { siteKey, secretKey };
  }
  return nodeEnv === 'production' ? null : turnstileTestKeys;
}

const RawControlPlaneEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    /** Shown by the health check, so that a deployment can tell when its version is running. */
    JOSTRIX_VERSION: z.string().default('development'),
    DATABASE_URL: z.string().min(1),
    QUEUE_REDIS_URL: z.string().min(1),
    SUPABASE_URL: z.string().url(),
    SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
    COOKIE_SECRET: z.string().min(32),
    ENCRYPTION_KEY: z.string().min(10),
    INTERNAL_API_TOKEN: z.string().min(16).optional(),
    WEB_URL: z.string().url().optional(),
    APP_URL: z.string().url().optional(),
    CONTROL_API_URL: z.string().url().optional(),
    API_URL: z.string().url().optional(),
    CONTROL_API_LISTEN_HOST: z.string().default('0.0.0.0'),
    CONTROL_API_LISTEN_PORT: z.coerce.number().int().positive().optional(),
    PORT: z.coerce.number().int().positive().optional(),
    RUNTIME_AGENT_URL: z.string().url().default('http://127.0.0.1:4300'),
    RUNTIME_AGENT_TOKEN: z.string().min(16).optional(),
    PROVISIONING_PROVIDER: z.enum(['agent', 'mock']).default('agent'),
    ADMIN_EMAILS: emailList(),
    TURNSTILE_SITE_KEY: z.string().optional(),
    TURNSTILE_SECRET_KEY: z.string().optional(),
    /** Full address of an ntfy topic, such as https://ntfy.sh/my-topic. Empty turns notifications off. */
    NTFY_TOPIC_URL: z
      .union([z.literal(''), z.string().url().startsWith('https://')])
      .default('')
      .transform((value) => value || null),
    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    STRIPE_FREE_PLAN_PRICE_ID: z.string().optional(),
    STRIPE_USAGE_PLAN_PRICE_ID: z.string().optional(),
    STRIPE_FIXED_PLAN_PRICE_ID: z.string().optional(),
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
    validateNoPlaceholder('COOKIE_SECRET', input.COOKIE_SECRET, ctx);
    validateNoPlaceholder('ENCRYPTION_KEY', input.ENCRYPTION_KEY, ctx);
    validateNoPlaceholder('INTERNAL_API_TOKEN', input.INTERNAL_API_TOKEN, ctx);
    validateNoPlaceholder('RUNTIME_AGENT_TOKEN', input.RUNTIME_AGENT_TOKEN, ctx);
    if (input.NODE_ENV === 'production') {
      validateNoPlaceholder('WEB_URL', webUrl, ctx);
      validateNoPlaceholder('CONTROL_API_URL', controlApiUrl, ctx);
      validateNoPlaceholder('RUNTIME_AGENT_URL', runtimeAgentUrl, ctx);
    }

    validateProductionPublicUrl('WEB_URL', webUrl, input.NODE_ENV, ctx);
    validateProductionPublicUrl('CONTROL_API_URL', controlApiUrl, input.NODE_ENV, ctx);
    validateProductionPublicUrl('SUPABASE_URL', input.SUPABASE_URL, input.NODE_ENV, ctx);
    validateProductionServiceUrl('RUNTIME_AGENT_URL', runtimeAgentUrl, input.NODE_ENV, ctx);

    if (Boolean(input.TURNSTILE_SITE_KEY) !== Boolean(input.TURNSTILE_SECRET_KEY)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['TURNSTILE_SITE_KEY'],
        message: 'TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY must be set together.',
      });
    }

    if (
      input.NODE_ENV === 'production' &&
      [input.TURNSTILE_SITE_KEY, input.TURNSTILE_SECRET_KEY].some((key) => key && turnstileTestKeyPattern.test(key))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['TURNSTILE_SECRET_KEY'],
        message: 'Turnstile test keys let every visitor through and cannot be used in production.',
      });
    }

    if (input.NODE_ENV === 'production' && input.PROVISIONING_PROVIDER === 'mock') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PROVISIONING_PROVIDER'],
        message: 'PROVISIONING_PROVIDER cannot be mock in production.',
      });
    }
  })
  .transform(({ TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, ...input }) => ({
    ...input,
    /** Null means the contact form is closed, because it must not run without bot protection. */
    TURNSTILE: resolveTurnstileKeys(TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, input.NODE_ENV),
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
    RUNTIME_AGENT_TOKEN: (input.RUNTIME_AGENT_TOKEN ?? input.INTERNAL_API_TOKEN)!,
  }));

export type ControlPlaneEnv = z.infer<typeof RawControlPlaneEnvSchema>;

export function parseControlPlaneEnv(input: NodeJS.ProcessEnv): ControlPlaneEnv {
  return RawControlPlaneEnvSchema.parse(input);
}
