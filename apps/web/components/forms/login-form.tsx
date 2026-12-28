'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Input } from '@jostrix/ui';
import { emailField } from '@/lib/account-fields';
import { ApiError, apiRequest } from '@/lib/api';
import { AuthCard, authLinkClass } from './auth-card';
import { FormError, FormField, PasswordInput } from './form-field';

const schema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
});

function verifyEmailPath(email: string) {
  return `/verify-email?email=${encodeURIComponent(email)}`;
}

export function LoginForm({ redirectTo, notice }: { redirectTo: string; notice?: string | undefined }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setUnconfirmedEmail(null);
    try {
      const result = await apiRequest<{ needsEmailVerification: boolean }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
        skipCsrf: true,
      });
      queryClient.clear();
      router.push(result.needsEmailVerification ? verifyEmailPath(values.email) : redirectTo);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        setUnconfirmedEmail(values.email);
      }
      form.setError('root', { message: error instanceof Error ? error.message : 'Unable to sign in.' });
    }
  });

  return (
    <AuthCard title="Sign in">
      <form className="space-y-4" noValidate onSubmit={(event) => void onSubmit(event)}>
        {notice ? <p className="text-sm leading-6 text-warning">{notice}</p> : null}
        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            aria-invalid={Boolean(errors.email)}
            aria-describedby="email-error"
            {...form.register('email')}
          />
        </FormField>
        <FormField id="password" label="Password" error={errors.password?.message}>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby="password-error"
            {...form.register('password')}
          />
        </FormField>
        <FormError>
          {errors.root?.message}
          {unconfirmedEmail ? (
            <Link href={verifyEmailPath(unconfirmedEmail)} className="ml-1 text-ink underline">
              Send the link again
            </Link>
          ) : null}
        </FormError>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
        <div className="flex items-center justify-between text-sm">
          <Link href="/forgot-password" className={authLinkClass}>
            Forgot password?
          </Link>
          <Link href="/signup" className={authLinkClass}>
            Create account
          </Link>
        </div>
      </form>
    </AuthCard>
  );
}
