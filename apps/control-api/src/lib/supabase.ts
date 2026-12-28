import {
  AuthApiError,
  type AuthError,
  createClient,
  isAuthError,
  isAuthRetryableFetchError,
  type Session,
  type SupabaseClient,
  type User,
} from '@supabase/supabase-js';
import { env } from '../env.js';

const authClientConfig = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
  global: {
    headers: {
      'X-Client-Info': 'jostrix-control-api',
    },
  },
} as const;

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

export class SupabaseAuthServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
    this.name = 'AuthError';
  }

  /** Supabase messages are written for end users, so the API may show them. */
  readonly expose = true;
}

function createPublicClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, authClientConfig);
}

type VerifyOtpParams = Parameters<ReturnType<typeof createPublicClient>['auth']['verifyOtp']>[0];

export type SupabaseOtpType = Extract<VerifyOtpParams, { token_hash: string }>['type'];

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function fallbackNameFromEmail(email: string) {
  const prefix = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
  if (!prefix) {
    return 'JoStrix User';
  }

  return prefix
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/** Replaces the Supabase messages that do not tell a customer what to do next. */
const friendlyMessages: Record<string, string> = {
  over_email_send_rate_limit: 'We just sent an email to this address. Wait a minute before asking for another.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  same_password: 'This is already your password. Choose a different one.',
};

function mapAuthError(error: AuthApiError | Error | null, fallbackMessage: string, statusCode = 400): never {
  if (isAuthRetryableFetchError(error)) {
    throw new SupabaseAuthServiceError('The sign-in service is temporarily unavailable.', 503);
  }

  const friendlyMessage = isAuthError(error) && error.code ? friendlyMessages[error.code] : undefined;
  if (isAuthError(error) && friendlyMessage) {
    throw new SupabaseAuthServiceError(friendlyMessage, error.status ?? statusCode);
  }

  if (error instanceof AuthApiError) {
    throw new SupabaseAuthServiceError(error.message || fallbackMessage, error.status || statusCode);
  }

  if (error) {
    throw new SupabaseAuthServiceError(error.message || fallbackMessage, statusCode);
  }

  throw new SupabaseAuthServiceError(fallbackMessage, statusCode);
}

function mapEmailError(error: AuthError): never {
  const failedToSend = error instanceof AuthApiError && error.status >= 500;
  if (failedToSend) {
    throw new SupabaseAuthServiceError('We could not send the email. Please try again in a few minutes.', 503);
  }
  mapAuthError(error, 'We could not send the email.');
}

function resolveMetadataValue(
  metadata: Record<string, unknown> | undefined,
  key: 'name' | 'organizationName',
) {
  const value = metadata?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function mapUser(user: User | null) {
  if (!user?.email) {
    throw new SupabaseAuthServiceError('Supabase did not return a valid email for this account.', 500);
  }

  const metadata = user.user_metadata as Record<string, unknown> | undefined;

  const organizationName = resolveMetadataValue(metadata, 'organizationName');

  return {
    id: user.id,
    email: user.email,
    emailNormalized: normalizeEmail(user.email),
    name: resolveMetadataValue(metadata, 'name') ?? fallbackNameFromEmail(user.email),
    ...(organizationName ? { organizationName } : {}),
    emailVerifiedAt: user.email_confirmed_at
      ? new Date(user.email_confirmed_at)
      : user.confirmed_at
        ? new Date(user.confirmed_at)
        : null,
  } satisfies SupabaseAuthUserProfile;
}

function mapSession(session: Session | null) {
  if (!session) {
    return null;
  }

  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ? new Date(session.expires_at * 1000) : null,
  } satisfies SupabaseSessionSnapshot;
}

function mapAuthResult(user: User | null, session: Session | null): SupabaseAuthResult {
  return {
    user: mapUser(user),
    session: mapSession(session),
  };
}

async function setSessionFromTokens(
  client: SupabaseClient,
  tokens: { accessToken: string; refreshToken: string },
) {
  const { data, error } = await client.auth.setSession({
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
  });

  if (error || !data.user) {
    mapAuthError(error, 'Unable to refresh the active session.', 401);
  }

  return mapAuthResult(data.user, data.session);
}

export async function signUpWithEmailPassword(input: {
  email: string;
  password: string;
  name: string;
  organizationName?: string | undefined;
  emailRedirectTo: string;
}) {
  const client = createPublicClient();
  const { data, error } = await client.auth.signUp({
    email: normalizeEmail(input.email),
    password: input.password,
    options: {
      emailRedirectTo: input.emailRedirectTo,
      data: {
        name: input.name,
        organizationName: input.organizationName,
      },
    },
  });

  if (error || !data.user) {
    mapAuthError(error, 'Unable to create your account.');
  }

  // For an address that is already registered Supabase answers with a made-up user instead of
  // an error. Storing that user would lock the real owner out of JoStrix.
  if (data.user.identities?.length === 0) {
    throw new SupabaseAuthServiceError(
      'An account with that email already exists. Sign in, or reset your password.',
      409,
    );
  }

  return mapAuthResult(data.user, data.session);
}

export async function signInWithEmailPassword(input: { email: string; password: string }) {
  const client = createPublicClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: normalizeEmail(input.email),
    password: input.password,
  });

  if (error instanceof AuthApiError && error.code === 'email_not_confirmed') {
    throw new SupabaseAuthServiceError('Confirm your email address first. Check your inbox for the link.', 403);
  }

  if (isAuthRetryableFetchError(error)) {
    throw new SupabaseAuthServiceError('The sign-in service is temporarily unavailable.', 503);
  }

  if (error || !data.user || !data.session) {
    throw new SupabaseAuthServiceError('Invalid email or password.', 401);
  }

  return mapAuthResult(data.user, data.session);
}

export async function refreshSessionFromCookies(tokens: {
  accessToken?: string;
  refreshToken: string;
}) {
  const client = createPublicClient();

  if (tokens.accessToken) {
    return setSessionFromTokens(client, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  }

  const { data, error } = await client.auth.refreshSession({
    refresh_token: tokens.refreshToken,
  });

  if (error || !data.user) {
    mapAuthError(error, 'Unable to refresh the active session.', 401);
  }

  return mapAuthResult(data.user, data.session);
}

export async function exchangeSessionTokens(tokens: {
  accessToken: string;
  refreshToken: string;
}) {
  return setSessionFromTokens(createPublicClient(), tokens);
}

export async function getUserFromAccessToken(accessToken: string) {
  const client = createPublicClient();
  const { data, error } = await client.auth.getUser(accessToken);

  if (error || !data.user) {
    mapAuthError(error, 'Invalid access token.', 401);
  }

  return mapUser(data.user);
}

export async function sendPasswordResetEmail(input: { email: string; redirectTo: string }) {
  const client = createPublicClient();
  const { error } = await client.auth.resetPasswordForEmail(normalizeEmail(input.email), {
    redirectTo: input.redirectTo,
  });

  if (error) {
    mapEmailError(error);
  }
}

export async function resendVerificationEmail(input: { email: string; redirectTo: string }) {
  const { error } = await createPublicClient().auth.resend({
    type: 'signup',
    email: normalizeEmail(input.email),
    options: { emailRedirectTo: input.redirectTo },
  });

  if (error) {
    mapEmailError(error);
  }
}

export async function verifyOtpToken(input: {
  tokenHash: string;
  type: SupabaseOtpType;
}) {
  const client = createPublicClient();
  const { data, error } = await client.auth.verifyOtp({
    token_hash: input.tokenHash,
    type: input.type,
  });

  if (error || !data.user) {
    mapAuthError(error, 'The link is invalid or has expired.');
  }

  return mapAuthResult(data.user, data.session);
}

function isRejected(error: unknown): error is SupabaseAuthServiceError {
  return error instanceof SupabaseAuthServiceError && error.statusCode < 500 && error.statusCode !== 429;
}

/** Answers 401 for a dead link, so the web app can tell it apart from a rejected password. */
async function openRecoverySession(open: () => Promise<SupabaseAuthResult>) {
  const session = await open().then(
    (result) => result.session,
    (error: unknown) => {
      if (isRejected(error)) {
        return null;
      }
      throw error;
    },
  );

  if (!session) {
    throw new SupabaseAuthServiceError('This reset link has expired or was already used.', 401);
  }
  return session;
}

/** A link works only once, so this session is what lets someone retry a rejected password. */
export function startPasswordRecovery(tokenHash: string) {
  return openRecoverySession(() => verifyOtpToken({ tokenHash, type: 'recovery' }));
}

export async function updatePassword(input: {
  accessToken: string;
  refreshToken: string;
  password: string;
}): Promise<SupabaseAuthResult> {
  const client = createPublicClient();
  const session = await openRecoverySession(() => setSessionFromTokens(client, input));
  const { data, error } = await client.auth.updateUser({ password: input.password });

  if (error || !data.user) {
    mapAuthError(error, 'Unable to update the password for this account.');
  }

  return { user: mapUser(data.user), session };
}

export async function updateUserName(input: { accessToken: string; refreshToken: string; name: string }) {
  const client = createPublicClient();
  await setSessionFromTokens(client, input);
  const { error } = await client.auth.updateUser({ data: { name: input.name } });
  if (error) {
    mapAuthError(error, 'Unable to change your name.');
  }
}

export async function signOutSession(tokens: { accessToken: string; refreshToken: string }) {
  const client = createPublicClient();

  try {
    await setSessionFromTokens(client, tokens);
  } catch {
    return;
  }

  const { error } = await client.auth.signOut({
    scope: 'local',
  });

  if (error) {
    mapAuthError(error, 'Unable to sign out the active session.', 400);
  }
}
