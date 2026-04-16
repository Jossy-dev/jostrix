import { describe, expect, it } from 'vitest';
import { MockProvisioningProvider } from './mock-provider.js';

describe('MockProvisioningProvider', () => {
  it('returns deterministic connection metadata', async () => {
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

    expect(result.endpointHost).toBe('127.0.0.1');
    expect(result.endpointPort).toBe(6400);
  });
});
