import { describe, expect, it } from 'vitest';
import { maskSecret, slugify } from './utils.js';

describe('utils', () => {
  it('slugifies names for projects and databases', () => {
    expect(slugify('Session Cache API')).toBe('session-cache-api');
  });

  it('masks secrets while keeping the tail visible', () => {
    expect(maskSecret('supersecret', 4)).toMatch(/cret$/);
  });
});
