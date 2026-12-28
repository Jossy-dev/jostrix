export interface SupabaseRedirectSession {
  accessToken: string;
  refreshToken: string;
  type: string | null;
}

export interface SupabaseRedirectError {
  error: string;
  errorDescription: string | null;
}

export function parseSupabaseRedirectHash(hash: string) {
  const normalizedHash = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!normalizedHash) {
    return { session: null, error: null };
  }

  const params = new URLSearchParams(normalizedHash);
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const error = params.get('error');

  if (error) {
    return {
      session: null,
      error: {
        error,
        errorDescription: params.get('error_description'),
      } satisfies SupabaseRedirectError,
    };
  }

  if (!accessToken || !refreshToken) {
    return { session: null, error: null };
  }

  return {
    session: {
      accessToken,
      refreshToken,
      type: params.get('type'),
    } satisfies SupabaseRedirectSession,
    error: null,
  };
}

/** Where a link from an email should have led, or null when the hash is an ordinary page anchor. */
export function authLinkDestination(hash: string) {
  const { session, error } = parseSupabaseRedirectHash(hash);
  if (error) {
    return '/login?notice=link-expired';
  }
  if (!session) {
    return null;
  }

  // Invited people have no password yet, so they choose one too.
  const choosesPassword = session.type === 'recovery' || session.type === 'invite';
  return `${choosesPassword ? '/reset-password' : '/verify-email'}${hash}`;
}
