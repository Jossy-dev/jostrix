import { Redis } from 'ioredis';
export interface RuntimeAddress {
    host: string;
    port: number;
    username: string;
    password: string;
    tls?: {
        rejectUnauthorized: boolean;
    };
}
/** Keeps one multiplexed connection per database and closes it when idle. */
export declare class ConnectionPool {
    private readonly resolveAddress;
    private readonly idleTimeoutMs;
    private readonly connections;
    private readonly sweeper;
    constructor(resolveAddress: (databaseId: string) => Promise<RuntimeAddress>, idleTimeoutMs?: number);
    get(databaseId: string): Promise<Redis>;
    release(databaseId: string): void;
    close(): void;
    private closeIdle;
}
//# sourceMappingURL=connection-pool.d.ts.map