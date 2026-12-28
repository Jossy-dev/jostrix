import { describe, expect, it } from 'vitest';
import { RateLimiter } from './rate-limiter.js';

describe('RateLimiter', () => {
  it('limits each key separately and recovers after a second', () => {
    const limiter = new RateLimiter();
    expect(limiter.tryAcquire('a', 2, 0)).toBe(true);
    expect(limiter.tryAcquire('a', 2, 10)).toBe(true);
    expect(limiter.tryAcquire('a', 2, 20)).toBe(false);
    expect(limiter.tryAcquire('b', 2, 20)).toBe(true);
    expect(limiter.tryAcquire('a', 2, 1_000)).toBe(true);
  });
});
