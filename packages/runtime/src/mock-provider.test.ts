import { describe, expect, it } from 'vitest';
import { MockProvisioningProvider } from './mock-provider.js';

const databaseId = 'db_123';

describe('MockProvisioningProvider', () => {
  it('returns internal-only connection metadata', async () => {
    const provider = new MockProvisioningProvider();
    const result = await provider.createDatabase({ databaseId, password: 'secret', memoryMb: 64 });
    expect(result).toMatchObject({ endpointHost: null, tlsEndpointHost: null, internalPort: 6379 });
  });

  it('stores values and rejects unknown commands', async () => {
    const provider = new MockProvisioningProvider();
    await provider.executeCommand({ databaseId, command: 'set', args: ['session:1', 'active'] });
    const { result } = await provider.executeCommand({ databaseId, command: 'GET', args: ['session:1'] });
    expect(result).toBe('active');
    await expect(provider.executeCommand({ databaseId, command: 'nope', args: [] })).rejects.toThrow(/unknown/);
  });

  it('reports usage counters that grow with traffic', async () => {
    const provider = new MockProvisioningProvider();
    const before = await provider.getStats(databaseId);
    await provider.executeCommand({ databaseId, command: 'incr', args: ['visits'] });
    await provider.executeCommand({ databaseId, command: 'ping', args: [] });
    const after = await provider.getStats(databaseId);
    expect(after.commands - before.commands).toBe(1);
    expect(after.runId).toBe(before.runId);
  });
});
