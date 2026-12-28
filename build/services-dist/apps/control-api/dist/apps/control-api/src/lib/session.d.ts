import { type SupabaseAuthResult, type SupabaseAuthUserProfile } from './supabase.js';
/** Distinguishes "this session is over" from "the auth service did not answer". */
export declare function isSessionRejected(error: unknown): boolean;
/** Verifies a token with Supabase, remembering the answer briefly to avoid a call per request. */
export declare function verifyAccessToken(accessToken: string): Promise<SupabaseAuthUserProfile>;
export declare function forgetAccessToken(accessToken: string): void;
/**
 * Refresh tokens are single use, and a page load sends several requests at once. Sharing one
 * refresh between them stops the slower requests from failing and signing the user out.
 */
export declare function refreshSession(refreshToken: string): Promise<SupabaseAuthResult>;
//# sourceMappingURL=session.d.ts.map