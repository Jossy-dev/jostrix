'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@jostrix/ui';
import { apiRequest } from '@/lib/api';
import { toast } from 'sonner';

const schema = z.object({
  name: z.string().min(2).max(64),
  organizationName: z.string().min(2).max(72),
  email: z.string().email(),
  password: z.string().min(10).max(128),
});

type FormValues = z.infer<typeof schema>;

export function SignupForm() {
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      organizationName: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await apiRequest<{ needsEmailVerification: boolean }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(values),
        skipCsrf: true,
      });
      toast.success(
        result.needsEmailVerification
          ? 'Account created. Check your inbox for the Supabase verification link.'
          : 'Account created. Your workspace is ready.',
      );
      router.push(
        result.needsEmailVerification
          ? `/verify-email?email=${encodeURIComponent(values.email)}`
          : '/app',
      );
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to create account');
    }
  });

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle>Create your JoStrix account</CardTitle>
        <CardDescription>
          Start with a free plan and get a production-grade control plane from day one.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={(event) => void onSubmit(event)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm text-slate-300" htmlFor="name">
                Your name
              </label>
              <Input id="name" {...form.register('name')} />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-slate-300" htmlFor="organizationName">
                Workspace name
              </label>
              <Input id="organizationName" {...form.register('organizationName')} />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-slate-300" htmlFor="signup-email">
              Email
            </label>
            <Input id="signup-email" type="email" {...form.register('email')} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-slate-300" htmlFor="signup-password">
              Password
            </label>
            <Input id="signup-password" type="password" {...form.register('password')} />
          </div>
          <p className="text-xs text-slate-400">
            Supabase will handle email verification and password recovery for this account.
          </p>
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Creating account...' : 'Start free'}
          </Button>
          <div className="text-sm text-slate-400">
            Already have an account?{' '}
            <Link href="/login" className="text-white hover:text-slate-200">
              Sign in
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
