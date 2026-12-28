'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Button, buttonClasses } from '@jostrix/ui';
import { ApiError, apiRequest, sessionStartedEvent } from '@/lib/api';
import { parseSupabaseRedirectHash } from '@/lib/supabase-redirect';
import { AuthCard } from './auth-card';
import { EmailLinkForm } from './email-link-form';

type Status = 'checking' | 'noLink' | 'verified' | 'failed' | 'unavailable';

async function confirmLink(tokenHash: string | null, type: string | null): Promise<Status> {
  if (tokenHash) {
    await apiRequest('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ tokenHash, type: type ?? 'signup' }),
      skipCsrf: true,
    });
    return 'verified';
  }

  const { session, error } = parseSupabaseRedirectHash(window.location.hash);
  if (!session) {
    return error ? 'failed' : 'noLink';
  }

  await apiRequest('/auth/session/exchange', {
    method: 'POST',
    body: JSON.stringify({ accessToken: session.accessToken, refreshToken: session.refreshToken }),
    skipCsrf: true,
  });
  window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
  return 'verified';
}

export function VerifyEmailCard({
  tokenHash,
  type,
  email,
}: {
  tokenHash: string | null;
  type: string | null;
  email: string | null;
}) {
  const [status, setStatus] = useState<Status>('checking');
  const hasStarted = useRef(false);

  useEffect(() => {
    // The link works once, and React runs effects twice in development.
    if (hasStarted.current) {
      return;
    }
    hasStarted.current = true;
    const showResult = (result: Status) => {
      setStatus(result);
      if (result === 'verified') {
        window.dispatchEvent(new Event(sessionStartedEvent));
      }
    };
    void confirmLink(tokenHash, type).then(showResult, (error: unknown) => {
      const wasRefused = error instanceof ApiError && error.status < 500 && error.status !== 429;
      setStatus(wasRefused ? 'failed' : 'unavailable');
    });
  }, [tokenHash, type]);

  if (status === 'noLink') {
    return <EmailLinkForm purpose="verify" alreadySentTo={email} />;
  }
  if (status === 'failed') {
    return (
      <EmailLinkForm
        purpose="verify"
        title="This link did not work"
        description="It has expired or was already used. If you already confirmed your email, sign in. Otherwise, get a new link."
      />
    );
  }
  if (status === 'unavailable') {
    return (
      <AuthCard
        title="We could not confirm your email yet"
        description="Something went wrong on our side. Your link may still work."
      >
        <Button className="w-full" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </AuthCard>
    );
  }
  if (status === 'verified') {
    return (
      <AuthCard title="Email confirmed">
        <Link href="/app" className={buttonClasses({ className: 'w-full' })}>
          Create your first database
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Confirming your email">
      <div role="status" className="h-1.5 w-full animate-pulse rounded-full bg-selected">
        <span className="sr-only">Confirming your email…</span>
      </div>
    </AuthCard>
  );
}
