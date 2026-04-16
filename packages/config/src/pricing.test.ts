import { describe, expect, it } from 'vitest';
import { estimateUsageInvoice, planCatalog } from './pricing.js';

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
});
