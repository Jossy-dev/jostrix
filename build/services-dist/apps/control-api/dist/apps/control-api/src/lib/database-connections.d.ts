interface DatabaseEndpointShape {
    id: string;
    endpointHost?: string | null;
    endpointPort?: number | null;
    tlsEndpointHost?: string | null;
    tlsEndpointPort?: number | null;
}
export declare function buildRestUrl(controlApiUrl: string, databaseId: string): string;
export declare function buildDatabaseConnectionBundle(database: DatabaseEndpointShape, controlApiUrl: string, redisPassword?: string | null): {
    rest: {
        url: string;
    };
    rediss: {
        host: string;
        port: number;
        connectionStringPreview: string;
        connectionString: string | null;
        exposure: "public";
    } | null;
    redis: {
        host: string;
        port: number;
        connectionStringPreview: string;
        connectionString: string | null;
        exposure: "private";
    } | null;
    preferredConnectionStringPreview: string;
    preferredConnectionString: string;
};
export {};
//# sourceMappingURL=database-connections.d.ts.map