import { describe, expect, it } from 'vitest';
import { authLinkDestination, parseSupabaseRedirectHash } from './supabase-redirect';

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

describe('authLinkDestination', () => {
  const tokens = '#access_token=access-123&refresh_token=refresh-123';

  it('sends each kind of link to its page and keeps the tokens', () => {
    expect(authLinkDestination(`${tokens}&type=recovery`)).toBe(`/reset-password${tokens}&type=recovery`);
    expect(authLinkDestination(`${tokens}&type=invite`)).toBe(`/reset-password${tokens}&type=invite`);
    expect(authLinkDestination(`${tokens}&type=signup`)).toBe(`/verify-email${tokens}&type=signup`);
  });

  it('explains a dead link on the sign-in page', () => {
    expect(authLinkDestination('#error=access_denied&error_code=otp_expired')).toBe(
      '/login?notice=link-expired',
    );
  });

  it('leaves ordinary page anchors alone', () => {
    expect(authLinkDestination('')).toBeNull();
    expect(authLinkDestination('#pricing')).toBeNull();
  });
});
