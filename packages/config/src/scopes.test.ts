import { describe, expect, it } from 'vitest';
import { scopesAllow } from './rbac.js';

describe('API key scopes', () => {
  it('grants only what the scopes name', () => {
    expect(scopesAllow(['databases:read'], 'database:read')).toBe(true);
    expect(scopesAllow(['databases:read'], 'database:write')).toBe(false);
    expect(scopesAllow(['databases:write'], 'database:delete')).toBe(false);
  });

  it('ignores unknown scopes', () => {
    expect(scopesAllow(['everything'], 'database:read')).toBe(false);
  });
});
