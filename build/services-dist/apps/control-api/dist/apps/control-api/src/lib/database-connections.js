const maskedSecret = '••••••••';
function buildRedisConnectionString(protocol, host, port, password) {
    return `${protocol}://default:${password}@${host}:${port}`;
}
function buildPreviewConnectionString(protocol, host, port) {
    return `${protocol}://default:${maskedSecret}@${host}:${port}`;
}
export function buildRestUrl(controlApiUrl, databaseId) {
    // The API may live under a path such as https://example.com/api, which `new URL` would drop.
    return `${controlApiUrl.replace(/\/+$/, '')}/rest/${databaseId}`;
}
export function buildDatabaseConnectionBundle(database, controlApiUrl, redisPassword) {
    const restUrl = buildRestUrl(controlApiUrl, database.id);
    const rediss = database.tlsEndpointHost && database.tlsEndpointPort
        ? {
            host: database.tlsEndpointHost,
            port: database.tlsEndpointPort,
            connectionStringPreview: buildPreviewConnectionString('rediss', database.tlsEndpointHost, database.tlsEndpointPort),
            connectionString: redisPassword
                ? buildRedisConnectionString('rediss', database.tlsEndpointHost, database.tlsEndpointPort, redisPassword)
                : null,
            exposure: 'public',
        }
        : null;
    const redis = database.endpointHost && database.endpointPort
        ? {
            host: database.endpointHost,
            port: database.endpointPort,
            connectionStringPreview: buildPreviewConnectionString('redis', database.endpointHost, database.endpointPort),
            connectionString: redisPassword
                ? buildRedisConnectionString('redis', database.endpointHost, database.endpointPort, redisPassword)
                : null,
            exposure: 'private',
        }
        : null;
    return {
        rest: {
            url: restUrl,
        },
        rediss,
        redis,
        preferredConnectionStringPreview: rediss?.connectionStringPreview ??
            redis?.connectionStringPreview ??
            'Internal runtime only · use the REST endpoint and issued tokens',
        preferredConnectionString: rediss?.connectionString ??
            redis?.connectionString ??
            'Internal runtime only. Use the REST endpoint and issued tokens.',
    };
}
//# sourceMappingURL=database-connections.js.map