import { z } from 'zod';

const WebEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_CONTROL_API_BASE_URL: z.string().min(1).optional(),
  NEXT_PUBLIC_API_BASE_URL: z.string().min(1).optional(),
  NEXT_PUBLIC_DOCS_URL: z.string().url().optional(),
}).transform((input) => ({
  ...input,
  NEXT_PUBLIC_CONTROL_API_BASE_URL:
    input.NEXT_PUBLIC_CONTROL_API_BASE_URL ?? input.NEXT_PUBLIC_API_BASE_URL ?? '/api',
}));

export type WebEnv = z.infer<typeof WebEnvSchema>;

export function parseWebEnv(input: NodeJS.ProcessEnv): WebEnv {
  return WebEnvSchema.parse(input);
}
