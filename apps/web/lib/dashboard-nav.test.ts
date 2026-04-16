import { describe, expect, it } from 'vitest';
import { getDashboardRouteMeta, isDashboardNavActive } from './dashboard-nav';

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

describe('getDashboardRouteMeta', () => {
  it('returns database detail copy for nested database routes', () => {
    expect(getDashboardRouteMeta('/app/databases/db_123')).toEqual({
      eyebrow: 'Runtime',
      title: 'Database detail',
      description: 'Inspect the individual Redis runtimes that sit underneath each project.',
    });
  });

  it('returns overview copy for the dashboard root', () => {
    expect(getDashboardRouteMeta('/app')).toEqual({
      eyebrow: 'Control Plane',
      title: 'Overview',
      description: 'See how many projects are live, what Redis is doing, and where to start a new setup.',
    });
  });
});
