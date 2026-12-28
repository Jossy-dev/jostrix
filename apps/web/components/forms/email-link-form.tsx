'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Input } from '@jostrix/ui';
import { emailField } from '@/lib/account-fields';
import { apiRequest } from '@/lib/api';
import { AuthCard, authLinkClass } from './auth-card';
import { FormError, FormField } from './form-field';

const schema = z.object({ email: emailField });

/** Supabase accepts one email per address per minute. */
const resendDelaySeconds = 60;

const purposes = {
  reset: {
    path: '/auth/forgot-password',
    title: 'Reset your password',
    description: 'We will email you a link to choose a new one.',
    sentMessage: (email: string) =>
      `If ${email} has a JoStrix account, a link to choose a new password is on its way.`,
  },
  verify: {
    path: '/auth/resend-verification',
    title: 'Confirm your email',
    description: 'We will email you a new link.',
    sentMessage: (email: string) => `Open the link we sent to ${email} to activate your account.`,
  },
};

/** Asks for an email address, sends a link to it, and lets the visitor send it again. */
export function EmailLinkForm({
  purpose,
  title,
  description,
  alreadySentTo = null,
}: {
  purpose: keyof typeof purposes;
  title?: string;
  description?: string;
  /** Skips the question when a link is already in this inbox. */
  alreadySentTo?: string | null;
}) {
  const copy = purposes[purpose];
  const [sentTo, setSentTo] = useState(alreadySentTo);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: alreadySentTo ?? '' },
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (secondsLeft === 0) {
      return;
    }
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1_000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const onSubmit = form.handleSubmit(async ({ email }) => {
    try {
      await apiRequest(copy.path, {
        method: 'POST',
        body: JSON.stringify({ email }),
        skipCsrf: true,
      });
      setSentTo(email);
      setSecondsLeft(resendDelaySeconds);
    } catch (error) {
      form.setError('root', {
        message: error instanceof Error ? error.message : 'We could not send the email.',
      });
    }
  });

  const backToSignIn = (
    <Link href="/login" className={authLinkClass}>
      Back to sign in
    </Link>
  );

  if (sentTo) {
    return (
      <AuthCard title="Check your inbox" description={copy.sentMessage(sentTo)}>
        <form className="space-y-4" noValidate onSubmit={(event) => void onSubmit(event)}>
          <p className="text-sm leading-6 text-muted">
            The link works once. Nothing after a few minutes? Look in your spam folder.
          </p>
          <FormError>{errors.root?.message}</FormError>
          <Button
            type="submit"
            variant="secondary"
            className="w-full tabular-nums"
            disabled={isSubmitting || secondsLeft > 0}
          >
            {secondsLeft > 0 ? `Send again in ${secondsLeft}s` : 'Send again'}
          </Button>
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              className={authLinkClass}
              onClick={() => {
                setSentTo(null);
                setSecondsLeft(0);
              }}
            >
              Use another email
            </button>
            {backToSignIn}
          </div>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={title ?? copy.title} description={description ?? copy.description}>
      <form className="space-y-4" noValidate onSubmit={(event) => void onSubmit(event)}>
        <FormField id="link-email" label="Email" error={errors.email?.message}>
          <Input
            id="link-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby="link-email-error"
            {...form.register('email')}
          />
        </FormField>
        <FormError>{errors.root?.message}</FormError>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Sending…' : 'Send link'}
        </Button>
        <div className="text-sm">{backToSignIn}</div>
      </form>
    </AuthCard>
  );
}
