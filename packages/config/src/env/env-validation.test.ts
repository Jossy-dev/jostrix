import { describe, expect, it } from 'vitest';
import { parseControlPlaneEnv } from './control-plane.js';
import { parseControlWorkerEnv } from './control-worker.js';
import { parseRuntimeAgentEnv } from './runtime-agent.js';

describe('environment validation', () => {
  it('rejects placeholder production control-plane URLs', () => {
    expect(() =>
      parseControlPlaneEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://postgres:postgres@db.internal:5432/jostrix',
        QUEUE_REDIS_URL: 'redis://default:secret@queue.internal:6379',
        SUPABASE_URL: 'https://your-project-ref.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_real_value_1234567890',
        COOKIE_SECRET: 'abcdefghijklmnopqrstuvwxyz123456',
        ENCRYPTION_KEY: 'encrypt-secret-12345',
        INTERNAL_API_TOKEN: 'internal-token-123456',
        WEB_URL: 'https://app.jostrix.com',
        CONTROL_API_URL: 'https://api.jostrix.com',
        RUNTIME_AGENT_URL: 'https://runtime.jostrix.com',
      }),
    ).toThrow(/SUPABASE_URL still contains a placeholder value/);
  });

  it('rejects mock provisioning in production worker envs', () => {
    expect(() =>
      parseControlWorkerEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://postgres:postgres@db.internal:5432/jostrix',
        QUEUE_REDIS_URL: 'redis://default:secret@queue.internal:6379',
        ENCRYPTION_KEY: 'encrypt-secret-12345',
        INTERNAL_API_TOKEN: 'internal-token-123456',
        RUNTIME_AGENT_URL: 'https://runtime.jostrix.com',
        PROVISIONING_PROVIDER: 'mock',
      }),
    ).toThrow(/PROVISIONING_PROVIDER cannot be mock in production/);
  });

  it('requires a runtime-agent token for runtime-agent startup', () => {
    expect(() =>
      parseRuntimeAgentEnv({
        NODE_ENV: 'production',
        RUNTIME_AGENT_URL: 'https://runtime.jostrix.com',
        RUNTIME_HOST_PROVIDER: 'docker',
      }),
    ).toThrow(/RUNTIME_AGENT_TOKEN or INTERNAL_API_TOKEN must be provided/);
  });

  it('rejects mock runtime-host provider in production', () => {
    expect(() =>
      parseRuntimeAgentEnv({
        NODE_ENV: 'production',
        RUNTIME_AGENT_URL: 'https://runtime.jostrix.com',
        INTERNAL_API_TOKEN: 'internal-token-123456',
        RUNTIME_HOST_PROVIDER: 'mock',
      }),
    ).toThrow(/RUNTIME_HOST_PROVIDER cannot be mock in production/);
  });

  it('falls back to local service URLs in development when placeholder URLs are present', () => {
    const env = parseControlPlaneEnv({
      NODE_ENV: 'development',
      DATABASE_URL: 'postgresql://postgres:postgres@db.internal:5432/jostrix',
      QUEUE_REDIS_URL: 'redis://default:secret@queue.internal:6379',
      SUPABASE_URL: 'https://real-project.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_real_value_1234567890',
      COOKIE_SECRET: 'abcdefghijklmnopqrstuvwxyz123456',
      ENCRYPTION_KEY: 'encrypt-secret-12345',
      INTERNAL_API_TOKEN: 'internal-token-123456',
      WEB_URL: 'https://app.your-domain.com',
      CONTROL_API_URL: 'https://api.your-domain.com',
      RUNTIME_AGENT_URL: 'https://runtime.your-domain.com',
    });

    expect(env.WEB_URL).toBe('http://127.0.0.1:3000');
    expect(env.CONTROL_API_URL).toBe('http://127.0.0.1:4000');
    expect(env.RUNTIME_AGENT_URL).toBe('http://127.0.0.1:4300');
  });

  it('rejects a Supabase transaction pooler URL without pgbouncer=true', () => {
    expect(() =>
      parseControlPlaneEnv({
        NODE_ENV: 'development',
        DATABASE_URL: 'postgresql://prisma.ref:secret@aws-0-eu-west-1.pooler.supabase.com:6543/postgres',
        QUEUE_REDIS_URL: 'redis://default:secret@queue.internal:6379',
        SUPABASE_URL: 'https://real-project.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_real_value_1234567890',
        COOKIE_SECRET: 'abcdefghijklmnopqrstuvwxyz123456',
        ENCRYPTION_KEY: 'encrypt-secret-12345',
        INTERNAL_API_TOKEN: 'internal-token-123456',
        WEB_URL: 'http://127.0.0.1:3000',
        CONTROL_API_URL: 'http://127.0.0.1:4000',
        RUNTIME_AGENT_URL: 'http://127.0.0.1:4300',
      }),
    ).toThrow(/transaction pooler on port 6543 without pgbouncer=true/);
  });

  it('rejects an Upstash queue URL without rediss', () => {
    expect(() =>
      parseControlWorkerEnv({
        NODE_ENV: 'development',
        DATABASE_URL: 'postgresql://postgres:postgres@db.internal:5432/jostrix',
        QUEUE_REDIS_URL: 'redis://default:secret@game-bug-102785.upstash.io:6379',
        ENCRYPTION_KEY: 'encrypt-secret-12345',
        INTERNAL_API_TOKEN: 'internal-token-123456',
        RUNTIME_AGENT_URL: 'http://127.0.0.1:4300',
      }),
    ).toThrow(/QUEUE_REDIS_URL points to Upstash and must use rediss:\/\//);
  });

  const controlPlaneEnv = {
    DATABASE_URL: 'postgresql://postgres:postgres@postgres:5432/jostrix',
    QUEUE_REDIS_URL: 'redis://queue:6379',
    SUPABASE_URL: 'https://project.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_1234567890',
    COOKIE_SECRET: 'cookie-secret-with-at-least-32-characters',
    ENCRYPTION_KEY: 'encryption-key-123',
    RUNTIME_AGENT_TOKEN: 'runtime-agent-token-123',
    WEB_URL: 'https://jostrix.com',
    CONTROL_API_URL: 'https://jostrix.com/api',
    RUNTIME_AGENT_URL: 'http://agent:4300',
  };

  it('only uses Turnstile test keys outside production', () => {
    const development = parseControlPlaneEnv({ ...controlPlaneEnv, NODE_ENV: 'development' });
    const production = parseControlPlaneEnv({ ...controlPlaneEnv, NODE_ENV: 'production' });

    expect(development.TURNSTILE?.siteKey).toBe('1x00000000000000000000AA');
    expect(production.TURNSTILE).toBeNull();
    expect(() =>
      parseControlPlaneEnv({
        ...controlPlaneEnv,
        NODE_ENV: 'production',
        TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
        TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
      }),
    ).toThrow(/cannot be used in production/);
  });

  it('refuses half a pair of Turnstile keys', () => {
    expect(() =>
      parseControlPlaneEnv({ ...controlPlaneEnv, NODE_ENV: 'production', TURNSTILE_SITE_KEY: '0x4AAAsite' }),
    ).toThrow(/must be set together/);
  });

  const agentEnv = {
    NODE_ENV: 'development',
    RUNTIME_AGENT_URL: 'http://127.0.0.1:4300',
    INTERNAL_API_TOKEN: 'internal-token-123456',
    RUNTIME_HOST_PROVIDER: 'docker',
  };

  it('refuses to publish databases without TLS', () => {
    expect(() => parseRuntimeAgentEnv({ ...agentEnv, REDIS_BIND_HOST: '0.0.0.0' })).toThrow(
      /REDIS_BIND_HOST must stay loopback-only/,
    );
  });

  it('requires a certificate directory when TLS is enabled', () => {
    expect(() => parseRuntimeAgentEnv({ ...agentEnv, REDIS_TLS_ENABLED: 'true' })).toThrow(
      /REDIS_TLS_CERT_DIR must be provided/,
    );
  });

  it('treats the text "false" as false', () => {
    expect(parseRuntimeAgentEnv({ ...agentEnv, REDIS_TLS_ENABLED: 'false' }).REDIS_TLS_ENABLED).toBe(false);
  });

  it('normalizes the administrator list', () => {
    const env = parseControlPlaneEnv({
      DATABASE_URL: 'postgresql://postgres:postgres@db.internal:5432/jostrix',
      QUEUE_REDIS_URL: 'redis://default:secret@queue.internal:6379',
      SUPABASE_URL: 'https://real-project.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_real_value_1234567890',
      COOKIE_SECRET: 'abcdefghijklmnopqrstuvwxyz123456',
      ENCRYPTION_KEY: 'encrypt-secret-12345',
      RUNTIME_AGENT_TOKEN: 'internal-token-123456',
      ADMIN_EMAILS: ' Owner@Company.com, second@company.com ',
    });
    expect(env.ADMIN_EMAILS).toEqual(['owner@company.com', 'second@company.com']);
  });
});
