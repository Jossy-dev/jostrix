import { sha256 } from '@jostrix/runtime';
import {
  getUserFromAccessToken,
  refreshSessionFromCookies,
  SupabaseAuthServiceError,
  type SupabaseAuthResult,
  type SupabaseAuthUserProfile,
} from './supabase.js';

const verifiedTokenTtlMs = 60_000;
const maxCachedTokens = 5_000;

const verifiedTokens = new Map<string, { user: SupabaseAuthUserProfile; expiresAt: number }>();
const pendingRefreshes = new Map<string, Promise<SupabaseAuthResult>>();

/** Distinguishes "this session is over" from "the auth service did not answer". */
export function isSessionRejected(error: unknown) {
  return (
    error instanceof SupabaseAuthServiceError &&
    error.statusCode >= 400 &&
    error.statusCode < 500 &&
    error.statusCode !== 429
  );
}

/** Verifies a token with Supabase, remembering the answer briefly to avoid a call per request. */
export async function verifyAccessToken(accessToken: string) {
  const key = sha256(accessToken);
  const cached = verifiedTokens.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  const user = await getUserFromAccessToken(accessToken);
  if (verifiedTokens.size >= maxCachedTokens) {
    verifiedTokens.clear();
  }
  verifiedTokens.set(key, { user, expiresAt: Date.now() + verifiedTokenTtlMs });
  return user;
}

export function forgetAccessToken(accessToken: string) {
  verifiedTokens.delete(sha256(accessToken));
}

/**
 * Refresh tokens are single use, and a page load sends several requests at once. Sharing one
 * refresh between them stops the slower requests from failing and signing the user out.
 */
export function refreshSession(refreshToken: string): Promise<SupabaseAuthResult> {
  const key = sha256(refreshToken);
  const pending = pendingRefreshes.get(key);
  if (pending) {
    return pending;
  }

  const refresh = refreshSessionFromCookies({ refreshToken }).finally(() => {
    setTimeout(() => pendingRefreshes.delete(key), 5_000).unref();
  });
  pendingRefreshes.set(key, refresh);
  return refresh;
}
