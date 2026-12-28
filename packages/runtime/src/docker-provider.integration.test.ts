import { execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DockerProvisioningProvider, type DockerProviderOptions } from './docker-provider.js';

/** Needs Docker. Run with: RUNTIME_DOCKER_TESTS=1 npm test --workspace @jostrix/runtime */
const enabled = process.env.RUNTIME_DOCKER_TESTS === '1';

const suffix = Date.now().toString(36);
const network = `jostrix_test_${suffix}`;
const databaseId = `test-${suffix}`;
const password = 'first-password-1234567890';
const docker = (...args: string[]) => execFileSync('docker', args, { encoding: 'utf8' }).trim();

const options: DockerProviderOptions = {
  dockerBinary: 'docker',
  image: 'valkey/valkey:8.1.5-alpine',
  network,
  adminSecret: 'integration-test-admin-secret-0123456789',
  publicHost: '127.0.0.1',
  bindHost: '127.0.0.1',
  portRange: { start: 17_400, end: 17_450 },
  connectVia: 'published',
};

async function connect(url: string, tls = false) {
  const client = new Redis(url, {
    lazyConnect: true,
    retryStrategy: () => null,
    maxRetriesPerRequest: 0,
    ...(tls ? { tls: { rejectUnauthorized: false } } : {}),
  });
  client.on('error', () => undefined);
  await client.connect();
  return client;
}

describe.runIf(enabled)('DockerProvisioningProvider with real containers', () => {
  const provider = new DockerProvisioningProvider(options);
  let url: string;
  const urlFor = (secret: string) => url.replace('PASSWORD', secret);

  beforeAll(async () => {
    docker('network', 'create', network);
    const result = await provider.createDatabase({ databaseId, password, memoryMb: 32 });
    url = `redis://default:PASSWORD@${result.endpointHost}:${result.endpointPort}`;
  }, 60_000);

  afterAll(async () => {
    await provider.deleteDatabase(databaseId);
    provider.close();
    docker('network', 'rm', network);
  }, 30_000);

  it('returns the same endpoint when creation is repeated', async () => {
    const again = await provider.createDatabase({ databaseId, password, memoryMb: 32 });
    expect(url).toContain(`:${again.endpointPort}`);
  });

  it('serves customers but refuses administrative commands', async () => {
    const client = await connect(urlFor(password));
    expect(await client.set('greeting', 'hello')).toBe('OK');
    expect(await client.get('greeting')).toBe('hello');
    expect(await client.eval('return redis.call("get", KEYS[1])', 1, 'greeting')).toBe('hello');

    for (const command of [
      ['CONFIG', 'GET', '*'],
      ['ACL', 'LIST'],
      ['REPLICAOF', 'example.org', '6379'],
      ['MIGRATE', 'example.org', '6379', 'greeting', '0', '100'],
      ['MODULE', 'LIST'],
      ['DEBUG', 'SLEEP', '0'],
      ['SHUTDOWN'],
      ['SAVE'],
    ] as const) {
      const [name, ...args] = command;
      await expect(client.call(name, ...args), name).rejects.toThrow(/NOPERM|not allowed/);
    }
    client.disconnect();
  });

  it('counts native and REST commands but not its own housekeeping', async () => {
    const before = await provider.getStats(databaseId);
    const client = await connect(urlFor(password));
    for (let index = 0; index < 25; index += 1) {
      await client.set(`key:${index}`, 'x'.repeat(100_000));
    }
    client.disconnect();
    await provider.executeCommand({ databaseId, command: 'get', args: ['greeting'] });
    await provider.checkHealth(databaseId);

    const after = await provider.getStats(databaseId);
    expect(after.runId).toBe(before.runId);
    expect(after.commands - before.commands).toBe(26);
    expect(after.networkBytes - before.networkBytes).toBeGreaterThan(2_500_000);
    expect(after.usedMemoryBytes).toBeGreaterThan(before.usedMemoryBytes + 2_000_000);
    expect(after.p95LatencyMs).toBeGreaterThan(0);
  });

  it('keeps a rotated password, data and suspension across restarts', async () => {
    const nextPassword = 'second-password-1234567890';
    const oldSession = await connect(urlFor(password));
    await provider.rotatePassword(databaseId, nextPassword);

    await expect(oldSession.get('greeting')).rejects.toThrow();
    await expect(connect(urlFor(password))).rejects.toThrow();
    // Appends are flushed to disk once per second.
    await new Promise((resolve) => setTimeout(resolve, 1_200));
    docker('restart', `jostrix-db-${databaseId}`);
    await provider.createDatabase({ databaseId, password, memoryMb: 32 });

    await expect(connect(urlFor(password))).rejects.toThrow();
    const client = await connect(urlFor(nextPassword));
    expect(await client.get('greeting')).toBe('hello');

    await provider.setAccess(databaseId, false);
    await expect(connect(urlFor(nextPassword))).rejects.toThrow();
    await provider.setAccess(databaseId, true);
    const resumed = await connect(urlFor(nextPassword));
    expect(await resumed.ping()).toBe('PONG');
    client.disconnect();
    resumed.disconnect();
  }, 60_000);

  it('enforces and resizes the memory limit', async () => {
    const fill = async () => {
      for (let index = 0; index < 40; index += 1) {
        await provider.executeCommand({
          databaseId,
          command: 'set',
          args: [`large:${index}`, 'x'.repeat(1024 * 1024)],
        });
      }
    };
    await expect(fill()).rejects.toThrow(/OOM/);
    await provider.resizeDatabase(databaseId, 80);
    await expect(fill()).resolves.toBeUndefined();
  }, 60_000);

  it('reports a missing database', async () => {
    expect(await provider.getStatus('does-not-exist')).toBe('missing');
    await expect(provider.deleteDatabase('does-not-exist')).resolves.toBeUndefined();
  });
});

describe.runIf(enabled)('DockerProvisioningProvider with TLS', () => {
  it('serves TLS and publishes only the encrypted port', async () => {
    // Docker Desktop only shares the home folder with containers by default.
    const certDir = mkdtempSync(path.join(homedir(), '.jostrix-test-tls-'));
    execFileSync(
      'openssl',
      ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost', '-keyout', 'tls.key', '-out', 'tls.crt'],
      { cwd: certDir, stdio: 'ignore' },
    );
    chmodSync(certDir, 0o755);
    chmodSync(path.join(certDir, 'tls.key'), 0o644);

    const tlsNetwork = `${network}_tls`;
    docker('network', 'create', tlsNetwork);
    const id = `${databaseId}-tls`;
    const provider = new DockerProvisioningProvider({ ...options, network: tlsNetwork, tlsCertDir: certDir });

    try {
      const result = await provider.createDatabase({ databaseId: id, password, memoryMb: 32 });
      expect(result.endpointPort).toBeNull();
      const port = result.tlsEndpointPort;

      const client = await connect(`rediss://default:${password}@127.0.0.1:${port}`, true);
      expect(await client.set('secure', 'yes')).toBe('OK');
      client.disconnect();
      await expect(connect(`redis://default:${password}@127.0.0.1:${port}`)).rejects.toThrow();
    } finally {
      await provider.deleteDatabase(id);
      provider.close();
      docker('network', 'rm', tlsNetwork);
      rmSync(certDir, { recursive: true });
    }
  }, 60_000);
});
