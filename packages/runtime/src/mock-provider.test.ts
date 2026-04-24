import { describe, expect, it } from 'vitest';
import { MockProvisioningProvider } from './mock-provider.js';

describe('MockProvisioningProvider', () => {
  it('returns internal-only connection metadata', async () => {
    const provider = new MockProvisioningProvider();
    const result = await provider.createDatabase({
      databaseId: 'db_123',
      slug: 'cache',
      image: 'valkey/valkey:8.1.5-alpine',
      password: 'secret',
      network: 'jostrix_runtime',
      publicHost: '127.0.0.1',
      portRange: { start: 6400, end: 6900 },
    });

    expect(result.endpointHost).toBeNull();
    expect(result.endpointPort).toBeNull();
    expect(result.internalHost).toBe('cache.mock');
  });

  it('executes mock commands and returns synthetic responses', async () => {
    const provider = new MockProvisioningProvider();
    const pingResult = await provider.executeCommand({
      databaseId: 'db_123',
      password: 'secret',
      command: 'ping',
      args: [],
    });
    const setResult = await provider.executeCommand({
      databaseId: 'db_123',
      password: 'secret',
      command: 'set',
      args: ['session:1', 'active'],
    });

    expect(pingResult.result).toBe('PONG');
    expect(setResult.result).toBe('OK');
  });

  it('reports a healthy mock runtime', async () => {
    const provider = new MockProvisioningProvider();
    const health = await provider.checkHealth({
      databaseId: 'db_123',
      password: 'secret',
    });

    expect(health.status).toBe('ready');
    expect(health.ok).toBe(true);
    expect(health.response).toBe('PONG');
  });
});
