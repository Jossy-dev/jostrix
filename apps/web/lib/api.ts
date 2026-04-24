'use client';

import { readCookie } from './utils';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

function isPublicAuthPath(path: string) {
  return (
    path === '/auth/login' ||
    path === '/auth/signup' ||
    path === '/auth/forgot-password' ||
    path === '/auth/reset-password' ||
    path === '/auth/verify-email' ||
    path === '/auth/session/exchange'
  );
}

function redirectToLoginIfNeeded(path: string) {
  if (typeof window === 'undefined') {
    return;
  }

  if (!window.location.pathname.startsWith('/app')) {
    return;
  }

  if (isPublicAuthPath(path)) {
    return;
  }

  const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const loginUrl = new URL('/login', window.location.origin);
  loginUrl.searchParams.set('redirect', currentPath);
  window.location.assign(loginUrl.toString());
}

export function normalizeApiPath(path: string) {
  return path === '/api' || path.startsWith('/api/') ? path : `/api${path}`;
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit & { skipCsrf?: boolean },
): Promise<T> {
  const headers = new Headers(init?.headers);
  const method = init?.method?.toUpperCase() ?? 'GET';

  if (!headers.has('content-type') && init?.body) {
    headers.set('content-type', 'application/json');
  }

  if (!init?.skipCsrf && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken = readCookie('jostrix_csrf');
    if (csrfToken) {
      headers.set('x-csrf-token', csrfToken);
    }
  }

  const response = await fetch(normalizeApiPath(path), {
    ...init,
    credentials: 'include',
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    if (response.status === 401) {
      redirectToLoginIfNeeded(path);
    }
    throw new ApiError(payload?.message ?? 'Request failed', response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
