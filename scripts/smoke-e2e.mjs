import { parseArgs } from 'node:util';
import { Redis } from 'ioredis';

class Session {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
  }

  async request(pathname, { method = 'GET', json, bearerToken } = {}) {
    const headers = new Headers();
    headers.set('accept', 'application/json');

    if (json !== undefined) {
      headers.set('content-type', 'application/json');
    }

    const cookieHeader = this.cookieHeader();
    if (cookieHeader) {
      headers.set('cookie', cookieHeader);
    }

    if (bearerToken) {
      headers.set('authorization', `Bearer ${bearerToken}`);
    }

    if (this.requiresCsrf(method)) {
      const csrfToken = this.cookies.get('jostrix_csrf');
      if (csrfToken) {
        headers.set('x-csrf-token', csrfToken);
      }
    }

    const response = await fetch(new URL(`${this.baseUrl.pathname.replace(/\/$/, '')}${pathname}`, this.baseUrl), {
      method,
      headers,
      body: json !== undefined ? JSON.stringify(json) : undefined,
      redirect: 'manual',
    });

    this.captureCookies(response);
    return response;
  }

  captureCookies(response) {
    const setCookies =
      typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : response.headers.get('set-cookie')
          ? [response.headers.get('set-cookie')]
          : [];

    for (const header of setCookies) {
      if (!header) {
        continue;
      }

      const [cookiePair] = header.split(';');
      const separatorIndex = cookiePair.indexOf('=');
      if (separatorIndex === -1) {
        continue;
      }

      const name = cookiePair.slice(0, separatorIndex).trim();
      const value = cookiePair.slice(separatorIndex + 1).trim();

      if (!name) {
        continue;
      }

      if (value === '') {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  cookieHeader() {
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }

  requiresCsrf(method) {
    return !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
  }
}

const { values } = parseArgs({
  options: {
    mode: { type: 'string' },
    baseUrl: { type: 'string' },
    email: { type: 'string' },
    password: { type: 'string' },
    name: { type: 'string' },
    region: { type: 'string' },
    engine: { type: 'string' },
    organization: { type: 'string' },
    help: { type: 'boolean' },
  },
});

if (values.help) {
  printHelp();
  process.exit(0);
}

const config = {
  mode: values.mode ?? process.env.SMOKE_MODE ?? 'login',
  baseUrl: values.baseUrl ?? process.env.SMOKE_BASE_URL,
  email: values.email ?? process.env.SMOKE_EMAIL,
  password: values.password ?? process.env.SMOKE_PASSWORD,
  name: values.name ?? process.env.SMOKE_NAME ?? `Smoke ${new Date().toISOString().slice(0, 19)}`,
  region: values.region ?? process.env.SMOKE_REGION ?? 'ca-east-1',
  engine: values.engine ?? process.env.SMOKE_ENGINE ?? 'REDIS',
  organization: values.organization ?? process.env.SMOKE_ORGANIZATION ?? 'JoStrix Smoke',
};

for (const key of ['baseUrl', 'email', 'password']) {
  if (!config[key]) {
    console.error(`Missing required value: ${key}`);
    printHelp();
    process.exit(1);
  }
}

const baseUrl = new URL(config.baseUrl);
const session = new Session(baseUrl);

let projectId = null;
let databaseId = null;
let restToken = null;
let redisPassword = null;
let cleanupFailed = false;

try {
  console.log(`Smoke target: ${baseUrl.origin}`);
  console.log(`Auth mode: ${config.mode}`);

  if (config.mode === 'signup') {
    const signup = await session.request('/auth/signup', {
      method: 'POST',
      json: {
        name: config.name,
        email: config.email,
        password: config.password,
        organizationName: config.organization,
      },
    });

    const signupBody = await expectJson(signup, 'Sign up');
    console.log(`Signed up as ${signupBody.user.email}`);

    if (signupBody.needsEmailVerification) {
      console.error(
        'Signup succeeded but Supabase requires email verification before an authenticated session can continue. Verify the email, then rerun with SMOKE_MODE=login.',
      );
      process.exit(2);
    }
  } else {
    const login = await session.request('/auth/login', {
      method: 'POST',
      json: {
        email: config.email,
        password: config.password,
      },
    });

    const loginBody = await expectJson(login, 'Login');
    console.log(`Logged in as ${loginBody.user.email}`);
  }

  const me = await session.request('/me');
  const meBody = await expectJson(me, 'Fetch /me');
  console.log(`Authenticated org: ${meBody.user.organizationName}`);

  const projectName = `${slugify(config.name)}-${Date.now()}`.slice(0, 50);
  const project = await session.request('/projects', {
    method: 'POST',
    json: {
      name: projectName,
      description: `Smoke test project created at ${new Date().toISOString()}`,
    },
  });
  const projectBody = await expectJson(project, 'Create project');
  projectId = projectBody.project.id;
  console.log(`Created project ${projectBody.project.name} (${projectId})`);

  const database = await session.request('/databases', {
    method: 'POST',
    json: {
      projectId,
      name: `${projectName}-redis`.slice(0, 60),
      regionCode: config.region,
      engine: config.engine,
    },
  });
  const databaseBody = await expectJson(database, 'Create database');
  databaseId = databaseBody.database.id;
  ({ restToken, redisPassword } = databaseBody.credentials);
  console.log(`Queued database ${databaseBody.database.name} (${databaseId})`);

  const readyDatabase = await waitForReadyDatabase(session, databaseId);
  console.log(`Database reached ${readyDatabase.status}`);

  const smokeKey = `smoke:${Date.now()}`;
  const smokeValue = `value-${Date.now()}`;

  await expectJson(
    await session.request(`/rest/${databaseId}/set`, {
      method: 'POST',
      bearerToken: restToken,
      json: { args: [smokeKey, smokeValue] },
    }),
    'REST SET',
  );

  const getBody = await expectJson(
    await session.request(`/rest/${databaseId}/get`, {
      method: 'POST',
      bearerToken: restToken,
      json: { args: [smokeKey] },
    }),
    'REST GET',
  );

  if (getBody.result !== smokeValue) {
    throw new Error(`REST GET returned ${JSON.stringify(getBody.result)} instead of ${JSON.stringify(smokeValue)}.`);
  }

  await expectJson(
    await session.request(`/rest/${databaseId}/del`, {
      method: 'POST',
      bearerToken: restToken,
      json: { args: [smokeKey] },
    }),
    'REST DEL',
  );
  console.log('REST SET/GET/DEL succeeded');

  const endpoint = readyDatabase.connections.rediss ?? readyDatabase.connections.redis;
  if (endpoint) {
    const useTls = Boolean(readyDatabase.connections.rediss);
    const nativeCommands = 20;
    await runRedisCommands(endpoint, useTls, redisPassword, nativeCommands);
    console.log(`Redis client connected to ${endpoint.host}:${endpoint.port}${useTls ? ' over TLS' : ''}`);

    const metered = await waitForMeteredCommands(session, databaseId, nativeCommands + 3);
    console.log(`Usage tracked: ${metered} commands`);
  }

  const rotated = await expectJson(
    await session.request(`/databases/${databaseId}/rotate-credentials`, {
      method: 'POST',
      json: {},
    }),
    'Rotate credentials',
  );
  restToken = rotated.credentials.restToken;
  console.log(`Rotated credentials (REST token ${maskSecret(restToken)})`);

  const pingAfterRotate = await expectJson(
    await session.request(`/rest/${databaseId}/ping`, {
      method: 'POST',
      bearerToken: restToken,
      json: { args: [] },
    }),
    'REST PING after credential rotation',
  );

  if (pingAfterRotate.result !== 'PONG') {
    throw new Error(`REST PING after rotation returned ${JSON.stringify(pingAfterRotate.result)} instead of "PONG".`);
  }

  const health = await expectJson(
    await session.request(`/databases/${databaseId}/health-check`, {
      method: 'POST',
      json: {},
    }),
    'Run health check',
  );

  if (!health.health.ok) {
    throw new Error(`Health check did not report success: ${JSON.stringify(health.health)}`);
  }
  console.log(`Health check passed at ${health.health.checkedAt}`);

  await expectEmpty(
    await session.request(`/databases/${databaseId}`, {
      method: 'DELETE',
      json: {},
    }),
    [202],
    'Delete database',
  );

  await waitForDatabaseDeletion(session, databaseId);
  console.log('Database deletion confirmed');
  databaseId = null;

  console.log('Smoke test completed successfully');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  cleanupFailed = true;
  process.exitCode = 1;
} finally {
  if (databaseId) {
    try {
      await session.request(`/databases/${databaseId}`, {
        method: 'DELETE',
        json: {},
      });
    } catch {
      // Best-effort cleanup only.
    }
  }

  if (cleanupFailed) {
    console.error('Cleanup was attempted on a best-effort basis. Check the database list if the run failed mid-flight.');
  }
}

async function runRedisCommands({ host, port }, useTls, password, count) {
  const client = new Redis({ host, port, password, lazyConnect: true, ...(useTls ? { tls: {} } : {}) });
  // Failures are reported by the awaited calls below.
  client.on('error', () => undefined);
  try {
    await client.connect();
    for (let index = 0; index < count; index += 1) {
      await client.incr('smoke:counter');
    }
  } finally {
    client.disconnect();
  }
}

/** The worker samples usage periodically, so allow a few sampling intervals. */
async function waitForMeteredCommands(session, databaseId, expected) {
  const deadline = Date.now() + 100_000;
  let metered = 0;
  while (Date.now() < deadline) {
    const body = await expectJson(await session.request(`/databases/${databaseId}`), 'Fetch usage');
    metered = body.database.commandCountMonth;
    if (metered === expected) {
      return metered;
    }
    await sleep(2_000);
  }
  throw new Error(`Expected ${expected} metered commands but found ${metered}.`);
}

async function waitForReadyDatabase(session, databaseId) {
  const startedAt = Date.now();
  const timeoutMs = 90_000;

  while (Date.now() - startedAt < timeoutMs) {
    const response = await session.request(`/databases/${databaseId}`);
    const body = await expectJson(response, 'Fetch database detail');
    const status = body.database.status;

    if (status === 'READY') {
      return body.database;
    }

    if (status === 'FAILED') {
      throw new Error(`Database ${databaseId} entered FAILED state during provisioning.`);
    }

    await sleep(1_000);
  }

  throw new Error(`Timed out waiting for database ${databaseId} to become READY.`);
}

async function waitForDatabaseDeletion(session, databaseId) {
  const startedAt = Date.now();
  const timeoutMs = 90_000;

  while (Date.now() - startedAt < timeoutMs) {
    const response = await session.request('/databases');
    const body = await expectJson(response, 'List databases');
    const exists = Array.isArray(body.items) && body.items.some((item) => item.id === databaseId);

    if (!exists) {
      return;
    }

    await sleep(1_000);
  }

  throw new Error(`Timed out waiting for database ${databaseId} to disappear from the active list.`);
}

async function expectJson(response, context) {
  const text = await response.text();
  let body;

  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`${context} returned non-JSON response: ${text}`);
  }

  if (!response.ok) {
    throw new Error(`${context} failed (${response.status}): ${body.message ?? text}`);
  }

  return body;
}

async function expectEmpty(response, allowedStatusCodes, context) {
  if (!allowedStatusCodes.includes(response.status)) {
    const text = await response.text();
    throw new Error(`${context} failed (${response.status}): ${text}`);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function slugify(input) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'smoke';
}

function maskSecret(value) {
  if (!value) {
    return 'missing';
  }

  if (value.length <= 8) {
    return `${value[0] ?? ''}••••`;
  }

  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

function printHelp() {
  console.log(`Usage:
  SMOKE_BASE_URL=https://example.com/api \\
  SMOKE_MODE=login \\
  SMOKE_EMAIL=verified-user@example.com \\
  SMOKE_PASSWORD='StrongPass123!' \\
  npm run smoke:e2e

Optional:
  --mode signup|login
  --name "Smoke User"
  --organization "JoStrix Smoke"
  --region ca-east-1
  --engine REDIS|VALKEY

Notes:
  - signup mode stops after account creation if Supabase requires email verification.
  - login mode is the best fit for a repeatable production smoke account.`);
}
