/** Fixed one-second windows per key. Suits a single API instance. */
export declare class RateLimiter {
    private readonly maxKeys;
    private readonly windows;
    constructor(maxKeys?: number);
    tryAcquire(key: string, limitPerSecond: number, now?: number): boolean;
}
//# sourceMappingURL=rate-limiter.d.ts.map