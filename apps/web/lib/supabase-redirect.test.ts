import { describe, expect, it } from 'vitest';
import { parseSupabaseRedirectHash } from './supabase-redirect';

describe('parseSupabaseRedirectHash', () => {
  it('extracts session tokens from a Supabase redirect hash', () => {
    expect(
      parseSupabaseRedirectHash(
        '#access_token=access-123&refresh_token=refresh-123&token_type=bearer&type=signup',
      ),
    ).toEqual({
      session: {
        accessToken: 'access-123',
        refreshToken: 'refresh-123',
        type: 'signup',
      },
      error: null,
    });
  });

  it('returns redirect errors when Supabase includes them in the hash', () => {
    expect(parseSupabaseRedirectHash('#error=access_denied&error_description=expired')).toEqual({
      session: null,
      error: {
        error: 'access_denied',
        errorDescription: 'expired',
      },
    });
  });
});
