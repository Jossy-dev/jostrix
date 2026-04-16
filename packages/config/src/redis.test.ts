import { describe, expect, it } from 'vitest';
import { validateRedisCommand } from './redis.js';

describe('validateRedisCommand', () => {
  it('accepts allowed commands within their arity range', () => {
    const result = validateRedisCommand('set', ['key', 'value']);
    expect(result.ok).toBe(true);
  });

  it('rejects unsupported commands', () => {
    const result = validateRedisCommand('flushall', []);
    expect(result.ok).toBe(false);
  });
});
