import { describe, expect, it } from 'vitest';
import { deriveDefaultDatabaseName } from './project-bootstrap';

describe('deriveDefaultDatabaseName', () => {
  it('creates a redis-friendly default from the project name', () => {
    expect(deriveDefaultDatabaseName('Checkout API')).toBe('checkout-api-redis');
  });

  it('falls back to redis when the project name is empty', () => {
    expect(deriveDefaultDatabaseName('   ')).toBe('redis');
  });
});
