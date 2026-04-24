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
        JWT_SECRET: '12345678901234567890123456789012',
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
      JWT_SECRET: '12345678901234567890123456789012',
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
        JWT_SECRET: '12345678901234567890123456789012',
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

  it('rejects a non-loopback plain Redis bind host', () => {
    expect(() =>
      parseRuntimeAgentEnv({
        NODE_ENV: 'development',
        RUNTIME_AGENT_URL: 'http://127.0.0.1:4300',
        INTERNAL_API_TOKEN: 'internal-token-123456',
        RUNTIME_HOST_PROVIDER: 'docker',
        REDIS_TCP_ENABLED: 'true',
        REDIS_TCP_BIND_HOST: '0.0.0.0',
      }),
    ).toThrow(/REDIS_TCP_BIND_HOST must stay loopback-only/);
  });

  it('requires a TLS PEM path when TLS Redis endpoints are enabled', () => {
    expect(() =>
      parseControlPlaneEnv({
        NODE_ENV: 'development',
        DATABASE_URL: 'postgresql://postgres:postgres@db.internal:5432/jostrix',
        QUEUE_REDIS_URL: 'redis://default:secret@queue.internal:6379',
        SUPABASE_URL: 'https://real-project.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_real_value_1234567890',
        JWT_SECRET: '12345678901234567890123456789012',
        COOKIE_SECRET: 'abcdefghijklmnopqrstuvwxyz123456',
        ENCRYPTION_KEY: 'encrypt-secret-12345',
        INTERNAL_API_TOKEN: 'internal-token-123456',
        WEB_URL: 'http://127.0.0.1:3000',
        CONTROL_API_URL: 'http://127.0.0.1:4000',
        RUNTIME_AGENT_URL: 'http://127.0.0.1:4300',
        REDIS_TLS_ENABLED: 'true',
      }),
    ).toThrow(/REDIS_TLS_PEM_PATH must be provided when REDIS_TLS_ENABLED=true/);
  });
});
