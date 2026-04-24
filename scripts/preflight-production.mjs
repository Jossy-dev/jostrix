import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    service: { type: 'string' },
    help: { type: 'boolean' },
  },
});

if (values.help || !values.service) {
  printHelp(values.service ? 0 : 1);
}

loadLocalEnv(process.cwd());

const service = values.service;
const nodeEnv = process.env.NODE_ENV ?? 'development';

const baseChecks = {
  'control-api': [
    'DATABASE_URL',
    'QUEUE_REDIS_URL',
    'SUPABASE_URL',
    'SUPABASE_PUBLISHABLE_KEY',
    'JWT_SECRET',
    'COOKIE_SECRET',
    'ENCRYPTION_KEY',
    'INTERNAL_API_TOKEN',
    'WEB_URL',
    'CONTROL_API_URL',
  ],
  'control-worker': [
    'DATABASE_URL',
    'QUEUE_REDIS_URL',
    'ENCRYPTION_KEY',
    'INTERNAL_API_TOKEN',
  ],
  'runtime-agent': ['RUNTIME_AGENT_URL', 'INTERNAL_API_TOKEN'],
};

if (!(service in baseChecks)) {
  console.error(`Unknown service "${service}".`);
  printHelp(1);
}

const errors = [];
for (const key of baseChecks[service]) {
  if (!process.env[key]) {
    errors.push(`${key} is required for ${service}.`);
  }
}

const placeholderKeys = {
  'control-api': [
    'DATABASE_URL',
    'QUEUE_REDIS_URL',
    'SUPABASE_URL',
    'SUPABASE_PUBLISHABLE_KEY',
    'JWT_SECRET',
    'COOKIE_SECRET',
    'ENCRYPTION_KEY',
    'INTERNAL_API_TOKEN',
    'RUNTIME_AGENT_TOKEN',
    'WEB_URL',
    'CONTROL_API_URL',
    'RUNTIME_AGENT_URL',
  ],
  'control-worker': [
    'DATABASE_URL',
    'QUEUE_REDIS_URL',
    'ENCRYPTION_KEY',
    'INTERNAL_API_TOKEN',
    'RUNTIME_AGENT_TOKEN',
    'CONTROL_API_URL',
    'RUNTIME_AGENT_URL',
  ],
  'runtime-agent': [
    'RUNTIME_AGENT_URL',
    'RUNTIME_AGENT_TOKEN',
    'INTERNAL_API_TOKEN',
    'DOCKER_NETWORK',
    'DOCKER_RUNTIME_IMAGE',
  ],
};

for (const key of placeholderKeys[service]) {
  const value = process.env[key];
  if (value && looksLikePlaceholder(value)) {
    errors.push(`${key} still contains a placeholder value.`);
  }
}

if (nodeEnv === 'production') {
  if (service === 'control-api' && process.env.PROVISIONING_PROVIDER === 'mock') {
    errors.push('PROVISIONING_PROVIDER cannot be mock in production for control-api.');
  }

  if (service === 'control-worker' && process.env.PROVISIONING_PROVIDER === 'mock') {
    errors.push('PROVISIONING_PROVIDER cannot be mock in production for control-worker.');
  }

  if (service === 'runtime-agent' && process.env.RUNTIME_HOST_PROVIDER === 'mock') {
    errors.push('RUNTIME_HOST_PROVIDER cannot be mock in production.');
  }

  if (service === 'control-api') {
    validateHttps('WEB_URL', errors);
    validateHttps('CONTROL_API_URL', errors);
    validateHttps('SUPABASE_URL', errors);
    validateServiceUrl('RUNTIME_AGENT_URL', errors);
  }

  if (service === 'control-worker') {
    validateServiceUrl('CONTROL_API_URL', errors);
    validateServiceUrl('RUNTIME_AGENT_URL', errors);
  }

  if (service === 'runtime-agent') {
    validateServiceUrl('RUNTIME_AGENT_URL', errors);
  }
}

if (process.env.PROVISIONING_PROVIDER === 'agent') {
  if (!process.env.RUNTIME_AGENT_URL) {
    errors.push('RUNTIME_AGENT_URL must be set when PROVISIONING_PROVIDER=agent.');
  }

  if (!process.env.RUNTIME_AGENT_TOKEN && !process.env.INTERNAL_API_TOKEN) {
    errors.push('RUNTIME_AGENT_TOKEN or INTERNAL_API_TOKEN must be set when PROVISIONING_PROVIDER=agent.');
  }
}

if (errors.length > 0) {
  console.error(`Production preflight failed for ${service}:`);
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(`Production preflight passed for ${service}.`);

function loadLocalEnv(startDir) {
  let currentDir = startDir;

  for (let depth = 0; depth < 4; depth += 1) {
    const envPath = path.join(currentDir, '.env');
    const envLocalPath = path.join(currentDir, '.env.local');

    const foundAny = existsSync(envPath) || existsSync(envLocalPath);
    if (foundAny) {
      if (existsSync(envPath)) {
        applyEnvFile(envPath);
      }

      if (existsSync(envLocalPath)) {
        applyEnvFile(envLocalPath);
      }

      return;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return;
    }

    currentDir = parentDir;
  }
}

function applyEnvFile(filePath) {
  const source = readFileSync(filePath, 'utf8');

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    if (!key || process.env[key] !== undefined) {
      continue;
    }

    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function looksLikePlaceholder(value) {
  return [
    /your-domain/i,
    /your-project-ref/i,
    /example\.com/i,
    /example\.org/i,
    /example\.net/i,
    /replace-me/i,
    /changeme/i,
    /dummy/i,
    /placeholder/i,
  ].some((pattern) => pattern.test(value.trim()));
}

function validateHttps(key, errors) {
  const value = process.env[key];
  if (!value) {
    return;
  }

  const url = new URL(value);
  if (url.protocol !== 'https:') {
    errors.push(`${key} must use https in production.`);
  }
}

function validateServiceUrl(key, errors) {
  const value = process.env[key];
  if (!value) {
    return;
  }

  const url = new URL(value);
  if (url.protocol === 'https:' || isLoopbackOrPrivateHost(url.hostname)) {
    return;
  }

  errors.push(`${key} must use https in production unless it points to a private host.`);
}

function isLoopbackOrPrivateHost(hostname) {
  const normalized = hostname.trim().toLowerCase();

  if (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === '[::1]'
  ) {
    return true;
  }

  if (normalized.startsWith('10.') || normalized.startsWith('192.168.')) {
    return true;
  }

  const match = normalized.match(/^172\.(\d{1,3})\./);
  if (!match) {
    return false;
  }

  const secondOctet = Number(match[1]);
  return secondOctet >= 16 && secondOctet <= 31;
}

function printHelp(exitCode) {
  console.log(`Usage:
  node scripts/preflight-production.mjs --service control-api
  node scripts/preflight-production.mjs --service control-worker
  node scripts/preflight-production.mjs --service runtime-agent
`);
  process.exit(exitCode);
}
