import { describe, expect, it } from 'vitest';
import { buildRedisUrl } from './connection';

const endpoint = { host: 'cache.example.com', port: 7400 };

describe('buildRedisUrl', () => {
  it('combines the endpoint and password', () => {
    expect(buildRedisUrl('rediss', endpoint, 'secret')).toBe('rediss://default:secret@cache.example.com:7400');
  });

  it('waits until both parts are known', () => {
    expect(buildRedisUrl('rediss', null, 'secret')).toBeNull();
    expect(buildRedisUrl('rediss', endpoint, null)).toBeNull();
  });
});
