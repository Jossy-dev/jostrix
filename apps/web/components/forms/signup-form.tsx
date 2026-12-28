'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Input } from '@jostrix/ui';
import { emailField, minPasswordLength, newPasswordField } from '@/lib/account-fields';
import { apiRequest } from '@/lib/api';
import { AuthCard, authLinkClass } from './auth-card';
import { FormError, FormField, PasswordInput } from './form-field';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(64, 'Use 64 characters or fewer.'),
  email: emailField,
  password: newPasswordField,
});

export function SignupForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await apiRequest<{ needsEmailVerification: boolean }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(values),
        skipCsrf: true,
      });
      queryClient.clear();
      router.push(
        result.needsEmailVerification ? `/verify-email?email=${encodeURIComponent(values.email)}` : '/app',
      );
      router.refresh();
    } catch (error) {
      form.setError('root', {
        message: error instanceof Error ? error.message : 'Unable to create your account.',
      });
    }
  });

  return (
    <AuthCard title="Create your account" description="Free plan, no card needed.">
      <form className="grid gap-4" noValidate onSubmit={(event) => void onSubmit(event)}>
        <FormField id="name" label="Your name" error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby="name-error"
            {...form.register('name')}
          />
        </FormField>
        <FormField id="signup-email" label="Email" error={errors.email?.message}>
          <Input
            id="signup-email"
            type="email"
            autoComplete="username"
            aria-invalid={Boolean(errors.email)}
            aria-describedby="signup-email-error"
            {...form.register('email')}
          />
        </FormField>
        <FormField
          id="signup-password"
          label="Password"
          error={errors.password?.message}
          hint={`At least ${minPasswordLength} characters.`}
        >
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby="signup-password-error"
            {...form.register('password')}
          />
        </FormField>
        <FormError>{errors.root?.message}</FormError>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </Button>
        <div className="text-sm text-muted">
          Already have an account?{' '}
          <Link href="/login" className={authLinkClass}>
            Sign in
          </Link>
        </div>
      </form>
    </AuthCard>
  );
}
