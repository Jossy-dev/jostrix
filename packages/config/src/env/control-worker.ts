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
    PROVISIONING_PROVIDER: z.enum(['agent', 'mock']).default('agent'),
    USAGE_SAMPLE_INTERVAL_SECONDS: z.coerce.number().int().min(5).max(3600).default(30),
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
  })
  .transform((input) => ({
    ...input,
    CONTROL_API_URL: resolveLocalDevUrl(input.CONTROL_API_URL, 'http://127.0.0.1:4000', input.NODE_ENV),
    RUNTIME_AGENT_URL: resolveLocalDevUrl(input.RUNTIME_AGENT_URL, 'http://127.0.0.1:4300', input.NODE_ENV)!,
    RUNTIME_AGENT_TOKEN: (input.RUNTIME_AGENT_TOKEN ?? input.INTERNAL_API_TOKEN)!,
  }));

export type ControlWorkerEnv = z.infer<typeof ControlWorkerEnvSchema>;

export function parseControlWorkerEnv(input: NodeJS.ProcessEnv): ControlWorkerEnv {
  return ControlWorkerEnvSchema.parse(input);
}
