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
  email: z.string().email(),
  password: z.string().min(10),
});

type FormValues = z.infer<typeof schema>;

export function LoginForm({ redirectTo = '/app' }: { redirectTo?: string }) {
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await apiRequest<{ needsEmailVerification: boolean }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
        skipCsrf: true,
      });
      toast.success(
        result.needsEmailVerification
          ? 'Signed in. Please confirm your email if you have not already.'
          : 'Welcome back to JoStrix.',
      );
      router.push(result.needsEmailVerification ? `/verify-email?email=${encodeURIComponent(values.email)}` : redirectTo);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to sign in');
    }
  });

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Access the JoStrix dashboard and managed database controls.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
          <div className="space-y-2">
            <label className="text-sm text-slate-300" htmlFor="email">
              Email
            </label>
            <Input id="email" type="email" {...form.register('email')} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-slate-300" htmlFor="password">
              Password
            </label>
            <Input id="password" type="password" {...form.register('password')} />
          </div>
          <p className="text-xs text-slate-400">
            Sign in with the email and password managed by your Supabase auth project.
          </p>
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
          <div className="flex items-center justify-between text-sm text-slate-400">
            <Link href="/forgot-password" className="text-white hover:text-slate-200">
              Forgot password?
            </Link>
            <Link href="/signup" className="text-white hover:text-slate-200">
              Create account
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
