interface Window {
  startedAt: number;
  count: number;
}

/** Fixed one-second windows per key. Suits a single API instance. */
export class RateLimiter {
  private readonly windows = new Map<string, Window>();

  constructor(private readonly maxKeys = 10_000) {}

  tryAcquire(key: string, limitPerSecond: number, now = Date.now()) {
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
