import { describe, expect, it } from 'vitest';
import { isDashboardNavActive } from './dashboard-nav';

describe('isDashboardNavActive', () => {
  it('matches the overview link only on the overview route', () => {
    expect(isDashboardNavActive('/app', '/app')).toBe(true);
    expect(isDashboardNavActive('/app/projects', '/app')).toBe(false);
  });

  it('matches nested dashboard routes for non-root navigation items', () => {
    expect(isDashboardNavActive('/app/databases/db_123', '/app/databases')).toBe(true);
    expect(isDashboardNavActive('/app/projects', '/app/databases')).toBe(false);
  });
});
