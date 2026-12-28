import { type SupabaseClient } from '@supabase/supabase-js';
export interface SupabaseAuthUserProfile {
    id: string;
    email: string;
    emailNormalized: string;
    name: string;
    organizationName?: string | undefined;
    emailVerifiedAt: Date | null;
}
export interface SupabaseSessionSnapshot {
    accessToken: string;
    refreshToken: string;
    expiresAt: Date | null;
}
export interface SupabaseAuthResult {
    user: SupabaseAuthUserProfile;
    session: SupabaseSessionSnapshot | null;
}
export declare class SupabaseAuthServiceError extends Error {
    readonly statusCode: number;
    constructor(message: string, statusCode?: number);
    /** Supabase messages are written for end users, so the API may show them. */
    readonly expose = true;
}
declare function createPublicClient(): SupabaseClient<any, "public", "public", any, any>;
type VerifyOtpParams = Parameters<ReturnType<typeof createPublicClient>['auth']['verifyOtp']>[0];
export type SupabaseOtpType = Extract<VerifyOtpParams, {
    token_hash: string;
}>['type'];
export declare function signUpWithEmailPassword(input: {
    email: string;
    password: string;
    name: string;
    organizationName?: string | undefined;
    emailRedirectTo: string;
}): Promise<SupabaseAuthResult>;
export declare function signInWithEmailPassword(input: {
    email: string;
    password: string;
}): Promise<SupabaseAuthResult>;
export declare function refreshSessionFromCookies(tokens: {
    accessToken?: string;
    refreshToken: string;
}): Promise<SupabaseAuthResult>;
export declare function exchangeSessionTokens(tokens: {
    accessToken: string;
    refreshToken: string;
}): Promise<SupabaseAuthResult>;
export declare function getUserFromAccessToken(accessToken: string): Promise<{
    emailVerifiedAt: Date | null;
    organizationName?: string;
    id: string;
    email: string;
    emailNormalized: string;
    name: string;
}>;
export declare function sendPasswordResetEmail(input: {
    email: string;
    redirectTo: string;
}): Promise<void>;
export declare function resendVerificationEmail(input: {
    email: string;
    redirectTo: string;
}): Promise<void>;
export declare function verifyOtpToken(input: {
    tokenHash: string;
    type: SupabaseOtpType;
}): Promise<SupabaseAuthResult>;
/** A link works only once, so this session is what lets someone retry a rejected password. */
export declare function startPasswordRecovery(tokenHash: string): Promise<SupabaseSessionSnapshot>;
export declare function updatePassword(input: {
    accessToken: string;
    refreshToken: string;
    password: string;
}): Promise<SupabaseAuthResult>;
export declare function updateUserName(input: {
    accessToken: string;
    refreshToken: string;
    name: string;
}): Promise<void>;
export declare function signOutSession(tokens: {
    accessToken: string;
    refreshToken: string;
}): Promise<void>;
export {};
//# sourceMappingURL=supabase.d.ts.map