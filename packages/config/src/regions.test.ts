import { describe, expect, it } from 'vitest';
import { defaultLaunchRegion, formatRegionLabel } from './regions.js';

describe('regions', () => {
  it('uses the full name of the default region', () => {
    expect(
      formatRegionLabel({
        code: defaultLaunchRegion.code,
        name: defaultLaunchRegion.city,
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
