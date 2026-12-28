'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@jostrix/ui';
import { minPasswordLength, newPasswordField } from '@/lib/account-fields';
import { ApiError, apiRequest } from '@/lib/api';
import { parseSupabaseRedirectHash } from '@/lib/supabase-redirect';
import { AuthCard } from './auth-card';
import { EmailLinkForm } from './email-link-form';
import { FormError, FormField, PasswordInput } from './form-field';

const schema = z.object({ password: newPasswordField });

interface RecoverySession {
  accessToken: string;
  refreshToken: string;
}

type LinkState = 'checking' | 'ready' | 'missing' | 'expired';

/** The link carries either a one-time token in the query or a ready session in the URL hash. */
export function ResetPasswordForm({ tokenHash }: { tokenHash: string | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [link, setLink] = useState<LinkState>(tokenHash ? 'ready' : 'checking');
  const [session, setSession] = useState<RecoverySession | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (tokenHash) {
      return;
    }

    const redirect = parseSupabaseRedirectHash(window.location.hash);
    setSession(redirect.session);
    if (redirect.session) {
      setLink('ready');
    } else {
      setLink(redirect.error ? 'expired' : 'missing');
    }
  }, [tokenHash]);

  /** Uses up the one-time token once and keeps its session, so a rejected password can be retried. */
  async function openSession() {
    if (session) {
      return session;
    }
    const opened = await apiRequest<RecoverySession>('/auth/recovery-session', {
      method: 'POST',
      body: JSON.stringify({ tokenHash }),
      skipCsrf: true,
    });
    setSession(opened);
    return opened;
  }

  const onSubmit = form.handleSubmit(async ({ password }) => {
    try {
      const { accessToken, refreshToken } = await openSession();
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ accessToken, refreshToken, password }),
        skipCsrf: true,
      });
      // Someone else may have been signed in on this browser.
      queryClient.clear();
      toast.success('Password updated. You are signed in.');
      router.replace('/app');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setLink('expired');
        return;
      }
      form.setError('root', {
        message: error instanceof Error ? error.message : 'We could not update your password.',
      });
    }
  });

  if (link === 'missing') {
    return <EmailLinkForm purpose="reset" />;
  }
  if (link === 'expired') {
    return (
      <EmailLinkForm
        purpose="reset"
        title="This link has expired"
        description="Reset links work once and only for a short time."
      />
    );
  }

  return (
    <AuthCard title="Choose a new password">
      <form className="space-y-4" noValidate onSubmit={(event) => void onSubmit(event)}>
        <FormField
          id="new-password"
          label="New password"
          error={errors.password?.message}
          hint={`At least ${minPasswordLength} characters.`}
        >
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby="new-password-error"
            {...form.register('password')}
          />
        </FormField>
        <FormError>{errors.root?.message}</FormError>
        <Button type="submit" className="w-full" disabled={link === 'checking' || isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save new password'}
        </Button>
      </form>
    </AuthCard>
  );
}
