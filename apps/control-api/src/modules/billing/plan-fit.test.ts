import { describe, expect, it } from 'vitest';
import { planCatalog } from '@jostrix/config';
import { explainPlanMisfit } from './plan-fit.js';

const { free } = planCatalog;
const database = (storageUsageMb: number, name = 'cache') => ({ name, storageUsageMb });

describe('explainPlanMisfit', () => {
  it('accepts databases within the limits', () => {
    expect(explainPlanMisfit(free, [])).toBeNull();
    expect(explainPlanMisfit(free, [database(1), database(free.databaseMemoryMb - 1)])).toBeNull();
  });

  it('refuses more databases than the plan includes', () => {
    const databases = Array.from({ length: free.maxDatabases + 2 }, () => database(0));
    expect(explainPlanMisfit(free, databases)).toContain('Delete 2 first');
  });

  it('refuses a database that would be full straight away', () => {
    expect(explainPlanMisfit(free, [database(free.databaseMemoryMb, 'sessions')])).toContain('"sessions"');
  });
});
