import { describe, expect, it } from 'vitest';
import { buildDatabaseConnectionBundle } from './database-connections.js';

describe('buildDatabaseConnectionBundle', () => {
  it('prefers the TLS endpoint when one is available', () => {
    const bundle = buildDatabaseConnectionBundle(
      {
        id: 'db_123',
        endpointHost: '127.0.0.1',
        endpointPort: 6401,
        tlsEndpointHost: 'cache.jostrix.dev',
        tlsEndpointPort: 7401,
      },
      'https://api.jostrix.dev',
      'secret-password',
    );

    expect(bundle.rest.url).toBe('https://api.jostrix.dev/rest/db_123');
    expect(bundle.rediss?.connectionString).toBe(
      'rediss://default:secret-password@cache.jostrix.dev:7401',
    );
    expect(bundle.redis?.connectionString).toBe(
      'redis://default:secret-password@127.0.0.1:6401',
    );
    expect(bundle.preferredConnectionString).toBe(
      'rediss://default:secret-password@cache.jostrix.dev:7401',
    );
  });

  it('falls back to REST-only guidance when no direct endpoint exists', () => {
    const bundle = buildDatabaseConnectionBundle(
      {
        id: 'db_456',
      },
      'https://api.jostrix.dev',
    );

    expect(bundle.rediss).toBeNull();
    expect(bundle.redis).toBeNull();
    expect(bundle.preferredConnectionString).toMatch(/Internal runtime only/);
  });
});
