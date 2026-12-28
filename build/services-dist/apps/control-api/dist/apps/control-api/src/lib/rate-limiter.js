/** Fixed one-second windows per key. Suits a single API instance. */
export class RateLimiter {
    maxKeys;
    windows = new Map();
    constructor(maxKeys = 10_000) {
        this.maxKeys = maxKeys;
    }
    tryAcquire(key, limitPerSecond, now = Date.now()) {
        const window = this.windows.get(key);
        if (!window || now - window.startedAt >= 1_000) {
            if (!window && this.windows.size >= this.maxKeys) {
                this.windows.clear();
            }
            this.windows.set(key, { startedAt: now, count: 1 });
            return true;
        }
        window.count += 1;
        return window.count <= limitPerSecond;
    }
}
//# sourceMappingURL=rate-limiter.js.map