import { describe, expect, it } from 'vitest';
import { buildDatabaseConnectionBundle, buildRestUrl } from './database-connections.js';

describe('buildDatabaseConnectionBundle', () => {
  it('prefers the TLS endpoint when one is available', () => {
    const bundle = buildDatabaseConnectionBundle(
      {
        id: 'db_123',
        endpointHost: '127.0.0.1',
        endpointPort: 6401,
        tlsEndpointHost: 'cache.example.com',
        tlsEndpointPort: 7401,
      },
      'https://api.example.com',
      'secret-password',
    );

    expect(bundle.rest.url).toBe('https://api.example.com/rest/db_123');
    expect(bundle.rediss?.connectionString).toBe(
      'rediss://default:secret-password@cache.example.com:7401',
    );
    expect(bundle.redis?.connectionString).toBe(
      'redis://default:secret-password@127.0.0.1:6401',
    );
    expect(bundle.preferredConnectionString).toBe(
      'rediss://default:secret-password@cache.example.com:7401',
    );
  });

  it('falls back to REST-only guidance when no direct endpoint exists', () => {
    const bundle = buildDatabaseConnectionBundle(
      {
        id: 'db_456',
      },
      'https://api.example.com',
    );

    expect(bundle.rediss).toBeNull();
    expect(bundle.redis).toBeNull();
    expect(bundle.preferredConnectionString).toMatch(/Internal runtime only/);
  });

  it('keeps the path of the public API address', () => {
    expect(buildRestUrl('https://example.com/api/', 'db_1')).toBe('https://example.com/api/rest/db_1');
  });
});
