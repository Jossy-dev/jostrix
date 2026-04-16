import {
  AuthApiError,
  createClient,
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

export type SupabaseAuthUserProfile = {
  id: string;
  email: string;
  emailNormalized: string;
  name: string;
  organizationName?: string | undefined;
  emailVerifiedAt: Date | null;
};

export type SupabaseSessionSnapshot = {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date | null;
};

export type SupabaseAuthResult = {
  user: SupabaseAuthUserProfile;
  session: SupabaseSessionSnapshot | null;
};

export class SupabaseAuthServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
  }
}

function createPublicClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, authClientConfig);
}

function createAdminClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, authClientConfig);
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

function mapAuthError(error: AuthApiError | Error | null, fallbackMessage: string, statusCode = 400): never {
  if (error instanceof AuthApiError) {
    throw new SupabaseAuthServiceError(error.message || fallbackMessage, error.status || statusCode);
  }

  if (error) {
    throw new SupabaseAuthServiceError(error.message || fallbackMessage, statusCode);
  }

  throw new SupabaseAuthServiceError(fallbackMessage, statusCode);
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
    mapAuthError(error, 'Unable to create your Supabase account.');
  }

  return mapAuthResult(data.user, data.session);
}

export async function signInWithEmailPassword(input: { email: string; password: string }) {
  const client = createPublicClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: normalizeEmail(input.email),
    password: input.password,
  });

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
    mapAuthError(error, 'Unable to start the password reset flow.');
  }
}

export async function verifyOtpToken(input: {
  tokenHash: string;
  type: SupabaseOtpType;
  fallbackMessage?: string;
}) {
  const client = createPublicClient();
  const { data, error } = await client.auth.verifyOtp({
    token_hash: input.tokenHash,
    type: input.type,
  });

  if (error || !data.user) {
    mapAuthError(error, input.fallbackMessage ?? 'The link is invalid or has expired.');
  }

  return mapAuthResult(data.user, data.session);
}

export async function updatePasswordWithRecovery(input: {
  tokenHash: string;
  type: SupabaseOtpType;
  password: string;
}) {
  const client = createPublicClient();
  const verified = await verifyOtpToken({
    tokenHash: input.tokenHash,
    type: input.type,
    fallbackMessage: 'The recovery link is invalid or has expired.',
  });

  if (!verified.session) {
    throw new SupabaseAuthServiceError('A recovery session could not be established.', 400);
  }

  await setSessionFromTokens(client, verified.session);

  const { data, error } = await client.auth.updateUser({
    password: input.password,
  });

  if (error || !data.user) {
    mapAuthError(error, 'Unable to update the password for this account.');
  }

  return {
    user: mapUser(data.user),
    session: verified.session,
  } satisfies SupabaseAuthResult;
}

export async function updatePasswordWithSessionTokens(input: {
  accessToken: string;
  refreshToken: string;
  password: string;
}) {
  const client = createPublicClient();
  const session = await setSessionFromTokens(client, {
    accessToken: input.accessToken,
    refreshToken: input.refreshToken,
  });

  const { data, error } = await client.auth.updateUser({
    password: input.password,
  });

  if (error || !data.user) {
    mapAuthError(error, 'Unable to update the password for this account.');
  }

  return {
    user: mapUser(data.user),
    session: session.session,
  } satisfies SupabaseAuthResult;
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

export async function deleteSupabaseAuthUser(userId: string) {
  const client = createAdminClient();
  const { error } = await client.auth.admin.deleteUser(userId);

  if (error) {
    mapAuthError(error, 'Unable to clean up the Supabase auth user.', 500);
  }
}
