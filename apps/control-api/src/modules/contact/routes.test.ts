import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const create = vi.fn();
const verify = vi.fn();
vi.mock('@jostrix/db', () => ({ prisma: { contactMessage: { create } } }));

const message = {
  name: ' Ada ',
  email: 'ada@example.com',
  message: 'Can I bring my own domain?',
  turnstileToken: 'token',
};

async function createTestApp(environment: Record<string, string> = {}) {
  vi.resetModules();
  for (const [name, value] of Object.entries({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/jostrix',
    QUEUE_REDIS_URL: 'redis://127.0.0.1:6379',
    SUPABASE_URL: 'https://project.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_1234567890',
    COOKIE_SECRET: 'cookie-secret-with-at-least-32-characters',
    ENCRYPTION_KEY: 'encryption-key-123',
    RUNTIME_AGENT_TOKEN: 'runtime-agent-token-123',
    TURNSTILE_SITE_KEY: '',
    TURNSTILE_SECRET_KEY: '',
    NTFY_TOPIC_URL: '',
    ...environment,
  })) {
    vi.stubEnv(name, value);
  }

  const Fastify = (await import('fastify')).default;
  const rateLimit = (await import('@fastify/rate-limit')).default;
  const sensible = (await import('@fastify/sensible')).default;
  const { errorHandler } = await import('../../lib/error-handler.js');
  const { contactRoutes } = await import('./routes.js');

  const app = Fastify();
  app.setErrorHandler(errorHandler);
  await app.register(rateLimit, { max: 300 });
  await app.register(sensible);
  await app.register(contactRoutes);
  return app;
}

const production = {
  NODE_ENV: 'production',
  WEB_URL: 'https://jostrix.com',
  CONTROL_API_URL: 'https://jostrix.com/api',
  RUNTIME_AGENT_URL: 'http://agent:4300',
};
const realKeys = { TURNSTILE_SITE_KEY: '0x4AAAsite', TURNSTILE_SECRET_KEY: '0x4AAAsecret' };

function cloudflareAnswers(body: unknown) {
  verify.mockResolvedValue({ json: () => Promise.resolve(body) });
}

describe('contact form', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('fetch', verify);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('stores a message once Cloudflare accepts the visitor', async () => {
    cloudflareAnswers({ success: true });
    const app = await createTestApp();
    const response = await app.inject({ method: 'POST', url: '/contact', payload: message });

    expect(response.statusCode).toBe(201);
    expect(create).toHaveBeenCalledWith({
      data: { name: 'Ada', email: 'ada@example.com', message: 'Can I bring my own domain?', company: null },
    });
  });

  it.each([
    ['a rejected visitor', { success: false, 'error-codes': ['timeout-or-duplicate'] }, 403],
    ['a wrong secret key', { success: false, 'error-codes': ['invalid-input-secret'] }, 503],
    ['an unreadable answer', 'oops', 503],
  ])('stores nothing after %s', async (_case, answer, statusCode) => {
    cloudflareAnswers(answer);
    const app = await createTestApp();
    const response = await app.inject({ method: 'POST', url: '/contact', payload: message });

    expect(response.statusCode).toBe(statusCode);
    expect(create).not.toHaveBeenCalled();
  });

  it('stores nothing when Cloudflare cannot be reached', async () => {
    verify.mockRejectedValue(new Error('offline'));
    const app = await createTestApp();
    const response = await app.inject({ method: 'POST', url: '/contact', payload: message });

    expect(response.statusCode).toBe(503);
    expect(response.json<{ message: string }>().message).toMatch(/cannot be sent right now/);
    expect(create).not.toHaveBeenCalled();
  });

  it('refuses a missing token without asking Cloudflare', async () => {
    const app = await createTestApp();
    const response = await app.inject({
      method: 'POST',
      url: '/contact',
      payload: { ...message, turnstileToken: '' },
    });

    expect(response.statusCode).toBe(400);
    expect(verify).not.toHaveBeenCalled();
  });

  it('only accepts tokens made for this form on this site in production', async () => {
    const app = await createTestApp({ ...production, ...realKeys });
    const send = () => app.inject({ method: 'POST', url: '/contact', payload: message });

    cloudflareAnswers({ success: true, hostname: 'evil.example', action: 'contact' });
    expect((await send()).statusCode).toBe(403);
    cloudflareAnswers({ success: true, hostname: 'jostrix.com', action: 'login' });
    expect((await send()).statusCode).toBe(403);
    cloudflareAnswers({ success: true, hostname: 'jostrix.com', action: 'contact' });
    expect((await send()).statusCode).toBe(201);
  });

  it('stays closed in production until keys are set', async () => {
    const app = await createTestApp(production);

    expect((await app.inject('/contact')).json()).toEqual({ turnstileSiteKey: null });
    expect((await app.inject({ method: 'POST', url: '/contact', payload: message })).statusCode).toBe(503);
    expect(create).not.toHaveBeenCalled();
  });

  describe('notifications', () => {
    const topic = 'https://ntfy.sh/jostrix-test';

    it('announces a saved message without saying who wrote or what', async () => {
      cloudflareAnswers({ success: true });
      const app = await createTestApp({ NTFY_TOPIC_URL: topic });
      await app.inject({ method: 'POST', url: '/contact', payload: message });

      const call = verify.mock.calls.find(([url]) => url === topic);
      expect(call).toBeDefined();
      expect(JSON.stringify(call)).not.toMatch(/Ada|ada@example\.com|domain/);
    });

    it('stays quiet when nothing was saved', async () => {
      cloudflareAnswers({ success: false, 'error-codes': ['invalid-input-response'] });
      const app = await createTestApp({ NTFY_TOPIC_URL: topic });
      await app.inject({ method: 'POST', url: '/contact', payload: message });

      expect(verify.mock.calls.some(([url]) => url === topic)).toBe(false);
    });

    it('still accepts the message when ntfy is down', async () => {
      verify.mockImplementation((url: string) =>
        url === topic
          ? Promise.reject(new Error('offline'))
          : Promise.resolve({ json: () => Promise.resolve({ success: true }) }),
      );
      const app = await createTestApp({ NTFY_TOPIC_URL: topic });
      const response = await app.inject({ method: 'POST', url: '/contact', payload: message });

      expect(response.statusCode).toBe(201);
    });
  });

  it('limits how often one address can send', async () => {
    cloudflareAnswers({ success: true });
    const app = await createTestApp();
    const codes: number[] = [];
    for (let index = 0; index < 6; index += 1) {
      codes.push((await app.inject({ method: 'POST', url: '/contact', payload: message })).statusCode);
    }

    expect(codes).toEqual([201, 201, 201, 201, 201, 429]);
  });
});
