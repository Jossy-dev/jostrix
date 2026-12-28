const maskedSecret = '••••••••';

interface DatabaseEndpointShape {
  id: string;
  endpointHost?: string | null;
  endpointPort?: number | null;
  tlsEndpointHost?: string | null;
  tlsEndpointPort?: number | null;
}

function buildRedisConnectionString(
  protocol: 'redis' | 'rediss',
  host: string,
  port: number,
  password: string,
) {
  return `${protocol}://default:${password}@${host}:${port}`;
}

function buildPreviewConnectionString(
  protocol: 'redis' | 'rediss',
  host: string,
  port: number,
) {
  return `${protocol}://default:${maskedSecret}@${host}:${port}`;
}

export function buildRestUrl(controlApiUrl: string, databaseId: string) {
  // The API may live under a path such as https://example.com/api, which `new URL` would drop.
  return `${controlApiUrl.replace(/\/+$/, '')}/rest/${databaseId}`;
}

export function buildDatabaseConnectionBundle(
  database: DatabaseEndpointShape,
  controlApiUrl: string,
  redisPassword?: string | null,
) {
  const restUrl = buildRestUrl(controlApiUrl, database.id);
  const rediss =
    database.tlsEndpointHost && database.tlsEndpointPort
      ? {
          host: database.tlsEndpointHost,
          port: database.tlsEndpointPort,
          connectionStringPreview: buildPreviewConnectionString(
            'rediss',
            database.tlsEndpointHost,
            database.tlsEndpointPort,
          ),
          connectionString: redisPassword
            ? buildRedisConnectionString(
                'rediss',
                database.tlsEndpointHost,
                database.tlsEndpointPort,
                redisPassword,
              )
            : null,
          exposure: 'public' as const,
        }
      : null;
  const redis =
    database.endpointHost && database.endpointPort
      ? {
          host: database.endpointHost,
          port: database.endpointPort,
          connectionStringPreview: buildPreviewConnectionString(
            'redis',
            database.endpointHost,
            database.endpointPort,
          ),
          connectionString: redisPassword
            ? buildRedisConnectionString(
                'redis',
                database.endpointHost,
                database.endpointPort,
                redisPassword,
              )
            : null,
          exposure: 'private' as const,
        }
      : null;

  return {
    rest: {
      url: restUrl,
    },
    rediss,
    redis,
    preferredConnectionStringPreview:
      rediss?.connectionStringPreview ??
      redis?.connectionStringPreview ??
      'Internal runtime only · use the REST endpoint and issued tokens',
    preferredConnectionString:
      rediss?.connectionString ??
      redis?.connectionString ??
      'Internal runtime only. Use the REST endpoint and issued tokens.',
  };
}
