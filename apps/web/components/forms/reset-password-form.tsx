'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@jostrix/ui';
import { apiRequest } from '@/lib/api';
import { parseSupabaseRedirectHash, type SupabaseRedirectSession } from '@/lib/supabase-redirect';
import { toast } from 'sonner';

const schema = z.object({
  password: z.string().min(10),
});

export function ResetPasswordForm({
  tokenHash,
  type,
}: {
  tokenHash: string | null;
  type: string | null;
}) {
  const router = useRouter();
  const [session, setSession] = useState<SupabaseRedirectSession | null>(null);
  const [linkReady, setLinkReady] = useState(Boolean(tokenHash));
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (tokenHash) {
      setLinkReady(true);
      return;
    }

    const { session: redirectSession, error } = parseSupabaseRedirectHash(window.location.hash);
    if (error) {
      toast.error(error.errorDescription ?? 'The password reset link is invalid or has expired.');
      setLinkReady(false);
      return;
    }

    setSession(redirectSession);
    setLinkReady(Boolean(redirectSession));
  }, [tokenHash]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (!tokenHash && !session) {
      toast.error('Missing reset token.');
      return;
    }

    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(
          tokenHash
            ? { tokenHash, type: type ?? 'recovery', password: values.password }
            : {
                accessToken: session?.accessToken,
                refreshToken: session?.refreshToken,
                password: values.password,
              },
        ),
        skipCsrf: true,
      });
      window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
      toast.success('Password updated. Your session is ready.');
      router.push('/app');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to reset password');
    }
  });

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Reset password</CardTitle>
        <CardDescription>Choose a new password for your JoStrix account.</CardDescription>
      </CardHeader>
      <CardContent>
        {!linkReady ? (
          <p className="text-sm text-slate-300">
            Open this page from the password reset link sent by Supabase.
          </p>
        ) : null}
        <form className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
          <div className="space-y-2">
            <label className="text-sm text-slate-300" htmlFor="reset-password">
              New password
            </label>
            <Input id="reset-password" type="password" {...form.register('password')} />
          </div>
          <Button type="submit" className="w-full" disabled={!linkReady || form.formState.isSubmitting}>
            Reset password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
