'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';
import { apiRequest } from '@/lib/api';
import { parseSupabaseRedirectHash } from '@/lib/supabase-redirect';
import { toast } from 'sonner';

export function VerifyEmailCard({
  tokenHash,
  type,
  email,
}: {
  tokenHash: string | null;
  type: string | null;
  email: string | null;
}) {
  const [status, setStatus] = useState<'checking' | 'idle' | 'loading' | 'success' | 'error'>(
    tokenHash ? 'loading' : 'checking',
  );

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        if (tokenHash) {
          setStatus('loading');
          await apiRequest('/auth/verify-email', {
            method: 'POST',
            body: JSON.stringify({ tokenHash, type: type ?? 'signup' }),
            skipCsrf: true,
          });
        } else {
          const { session, error } = parseSupabaseRedirectHash(window.location.hash);
          if (error) {
            throw new Error(error.errorDescription ?? 'The verification link is invalid or has expired.');
          }

          if (!session) {
            if (!cancelled) {
              setStatus('idle');
            }
            return;
          }

          setStatus('loading');
          await apiRequest('/auth/session/exchange', {
            method: 'POST',
            body: JSON.stringify({
              accessToken: session.accessToken,
              refreshToken: session.refreshToken,
            }),
            skipCsrf: true,
          });
          window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
        }

        if (cancelled) {
          return;
        }

        setStatus('success');
        toast.success('Email verified.');
      } catch (error) {
        if (cancelled) {
          return;
        }

        setStatus('error');
        toast.error(error instanceof Error ? error.message : 'Unable to verify email');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tokenHash, type]);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Verify your email</CardTitle>
        <CardDescription>
          {status === 'success'
            ? 'Your account is verified and ready to use.'
            : 'Confirm your JoStrix account to continue into the dashboard.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-slate-300">
        {status === 'checking' || status === 'loading' ? <p>Verifying your email now...</p> : null}
        {status === 'idle' ? (
          <p>
            Open this page from the verification link sent by Supabase{email ? ` for ${email}` : ''}.
          </p>
        ) : null}
        {status === 'error' ? (
          <p>The verification link is invalid or has expired. Request a fresh link by signing in again.</p>
        ) : null}
        {status === 'success' ? (
          <Link href="/app">
            <Button className="w-full">Open dashboard</Button>
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
}
