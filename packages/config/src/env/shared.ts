import { z } from 'zod';

const placeholderPatterns = [
  /your-domain/i,
  /your-project-ref/i,
  /example\.com/i,
  /example\.org/i,
  /example\.net/i,
  /replace-me/i,
  /changeme/i,
  /dummy/i,
  /placeholder/i,
];

function isPrivateIpv4(hostname: string) {
  if (hostname.startsWith('10.')) {
    return true;
  }

  if (hostname.startsWith('192.168.')) {
    return true;
  }

  const match = hostname.match(/^172\.(\d{1,3})\./);
  if (!match) {
    return false;
  }

  const secondOctet = Number(match[1]);
  return secondOctet >= 16 && secondOctet <= 31;
}

export function isLoopbackOrPrivateHost(hostname: string) {
  const normalized = hostname.trim().toLowerCase();

  return (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === '[::1]' ||
    isPrivateIpv4(normalized)
  );
}

export function looksLikePlaceholder(value: string) {
  const normalized = value.trim();
  return placeholderPatterns.some((pattern) => pattern.test(normalized));
}

export function resolveLocalDevUrl(
  value: string | undefined,
  fallbackUrl: string,
  nodeEnv: string,
) {
  if (nodeEnv === 'production') {
    return value;
  }

  if (!value || looksLikePlaceholder(value)) {
    return fallbackUrl;
  }

  return value;
}

export function validateRequiredTokenPair(
  input: Partial<Record<'RUNTIME_AGENT_TOKEN' | 'INTERNAL_API_TOKEN', string | undefined>>,
  ctx: z.RefinementCtx,
  key: 'RUNTIME_AGENT_TOKEN' | 'INTERNAL_API_TOKEN' = 'RUNTIME_AGENT_TOKEN',
) {
  if (input.RUNTIME_AGENT_TOKEN || input.INTERNAL_API_TOKEN) {
    return;
  }

  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: [key],
    message: 'RUNTIME_AGENT_TOKEN or INTERNAL_API_TOKEN must be provided.',
  });
}

export function validateNoPlaceholder(
  key: string,
  value: string | undefined,
  ctx: z.RefinementCtx,
) {
  if (!value || !looksLikePlaceholder(value)) {
    return;
  }

  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: [key],
    message: `${key} still contains a placeholder value and must be replaced.`,
  });
}

export function validateProductionPublicUrl(
  key: string,
  value: string | undefined,
  nodeEnv: string,
  ctx: z.RefinementCtx,
) {
  if (!value || nodeEnv !== 'production') {
    return;
  }

  const url = new URL(value);
  if (url.protocol !== 'https:') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [key],
      message: `${key} must use https in production.`,
    });
  }
}

export function validateProductionServiceUrl(
  key: string,
  value: string | undefined,
  nodeEnv: string,
  ctx: z.RefinementCtx,
) {
  if (!value || nodeEnv !== 'production') {
    return;
  }

  const url = new URL(value);
  if (url.protocol === 'https:' || isLoopbackOrPrivateHost(url.hostname)) {
    return;
  }

  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: [key],
    message: `${key} must use https in production unless it points to a private host.`,
  });
}

export function validatePrismaPoolerUrl(
  key: string,
  value: string | undefined,
  ctx: z.RefinementCtx,
) {
  if (!value) {
    return;
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return;
  }

  const hostname = url.hostname.toLowerCase();
  const isSupabasePooler = hostname.includes('.pooler.supabase.com');
  const isTransactionPooler = (url.port || '') === '6543';
  const isPgBouncerConfigured = url.searchParams.get('pgbouncer') === 'true';

  if (!isSupabasePooler || !isTransactionPooler || isPgBouncerConfigured) {
    return;
  }

  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: [key],
    message:
      `${key} is using the Supabase transaction pooler on port 6543 without pgbouncer=true. ` +
      'Use the session pooler/direct URL, or append ?pgbouncer=true.',
  });
}

export function validateUpstashRedisUrl(
  key: string,
  value: string | undefined,
  ctx: z.RefinementCtx,
) {
  if (!value) {
    return;
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return;
  }

  if (!url.hostname.toLowerCase().includes('.upstash.io')) {
    return;
  }

  if (url.protocol === 'rediss:') {
    return;
  }

  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: [key],
    message: `${key} points to Upstash and must use rediss:// for TLS.`,
  });
}
