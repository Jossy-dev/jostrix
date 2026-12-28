import { describe, expect, it } from 'vitest';
import { safeRedirect } from './safe-redirect';

describe('safeRedirect', () => {
  it('keeps links into the dashboard', () => {
    expect(safeRedirect('/app/usage?range=7d')).toBe('/app/usage?range=7d');
  });

  it.each([undefined, '', 'https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/apple'])(
    'replaces %s with the dashboard',
    (path) => {
      expect(safeRedirect(path)).toBe('/app');
    },
  );
});
