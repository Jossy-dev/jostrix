import { describe, expect, it } from 'vitest';
import { databaseMemoryFor, estimateUsageInvoice, isOverQuota, planCatalog, usagePeriodStart } from './pricing.js';

describe('pricing', () => {
  it('returns no overage for fixed plans within quota', () => {
    const estimate = estimateUsageInvoice('fixed', planCatalog.fixed.monthlyCommands - 1, 2048);
    expect(estimate.subtotalUsd).toBe(planCatalog.fixed.monthlyPriceUsd);
  });

  it('calculates command overage for usage plan', () => {
    const estimate = estimateUsageInvoice('usage', planCatalog.usage.monthlyCommands + 200_000, 1024);
    expect(estimate.subtotalUsd).toBeGreaterThan(0);
    expect(estimate.lineItems.some((item) => item.description.includes('Command overage'))).toBe(true);
  });

  it('cuts off plans without overage pricing once the allowance is used', () => {
    const { free, usage } = planCatalog;
    expect(isOverQuota(free, { commands: free.monthlyCommands - 1, bandwidthMb: 0 })).toBe(false);
    expect(isOverQuota(free, { commands: free.monthlyCommands, bandwidthMb: 0 })).toBe(true);
    expect(isOverQuota(free, { commands: 0, bandwidthMb: free.monthlyBandwidthMb })).toBe(true);
    expect(isOverQuota(usage, { commands: usage.monthlyCommands * 2, bandwidthMb: 0 })).toBe(false);
  });

  it('never sizes a database beyond half of its server', () => {
    for (const plan of Object.values(planCatalog)) {
      expect(databaseMemoryFor(plan, 512)).toBeLessThanOrEqual(256);
      expect(databaseMemoryFor(plan, 16_384)).toBe(plan.databaseMemoryMb);
    }
    expect(databaseMemoryFor(planCatalog.free, 512)).toBe(planCatalog.free.databaseMemoryMb);
  });

  it('starts usage periods on the first of the month in UTC', () => {
    expect(usagePeriodStart(new Date('2026-12-31T23:59:59Z')).toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });
});
