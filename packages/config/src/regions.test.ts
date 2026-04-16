import { describe, expect, it } from 'vitest';
import { defaultLaunchRegion, formatRegionLabel } from './regions.js';

describe('regions', () => {
  it('normalizes the default Contabo EU region to EU (Frankfurt)', () => {
    expect(
      formatRegionLabel({
        code: defaultLaunchRegion.code,
        name: 'Frankfurt',
      }),
    ).toBe(defaultLaunchRegion.name);
  });

  it('preserves non-default region names', () => {
    expect(
      formatRegionLabel({
        code: 'us-east-1',
        name: 'Ashburn',
      }),
    ).toBe('Ashburn');
  });
});
