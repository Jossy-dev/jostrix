import { describe, expect, it } from 'vitest';
import { normalizeApiPath } from './api';

describe('normalizeApiPath', () => {
  it('prefixes ordinary control-plane paths with the Next proxy base', () => {
    expect(normalizeApiPath('/projects')).toBe('/api/projects');
    expect(normalizeApiPath('/api-keys')).toBe('/api/api-keys');
  });

  it('preserves paths that are already under the Next proxy namespace', () => {
    expect(normalizeApiPath('/api')).toBe('/api');
    expect(normalizeApiPath('/api/projects')).toBe('/api/projects');
  });
});
