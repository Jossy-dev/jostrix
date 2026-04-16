import { describe, expect, it } from 'vitest';
import { getRevealRange, splitWords } from './landing-text';

describe('splitWords', () => {
  it('normalizes extra whitespace when splitting copy into reveal tokens', () => {
    expect(splitWords('  Managed   Redis   for  builders ')).toEqual([
      'Managed',
      'Redis',
      'for',
      'builders',
    ]);
  });
});

describe('getRevealRange', () => {
  it('returns stable stagger ranges inside the requested progress window', () => {
    expect(getRevealRange(0, 4, 0.1, 0.9)).toEqual([0.1, 0.32000000000000006]);
    expect(getRevealRange(3, 4, 0.1, 0.9)).toEqual([0.7000000000000001, 0.9]);
  });
});
