import { z } from 'zod';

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
    PROVISIONING_PORT_START: z.coerce.number().int().positive().default(6400),
    PROVISIONING_PORT_END: z.coerce.number().int().positive().default(6900),
    DATABASE_PUBLIC_HOST: z.string().default('127.0.0.1'),
  })
  .transform((input) => ({
    ...input,
    RUNTIME_AGENT_LISTEN_PORT:
      input.RUNTIME_AGENT_LISTEN_PORT ??
      input.PORT ??
      Number(new URL(input.RUNTIME_AGENT_URL).port || '4300'),
    RUNTIME_AGENT_TOKEN: input.RUNTIME_AGENT_TOKEN ?? input.INTERNAL_API_TOKEN ?? 'replace-me',
  }));

export type RuntimeAgentEnv = z.infer<typeof RuntimeAgentEnvSchema>;

export function parseRuntimeAgentEnv(input: NodeJS.ProcessEnv): RuntimeAgentEnv {
  return RuntimeAgentEnvSchema.parse(input);
}
