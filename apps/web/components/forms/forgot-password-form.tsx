'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@jostrix/ui';
import { apiRequest } from '@/lib/api';
import { toast } from 'sonner';

const schema = z.object({
  email: z.string().email(),
});

export function ForgotPasswordForm() {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(values),
        skipCsrf: true,
      });
      toast.success('If the account exists, Supabase will send a password reset email.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to create reset link');
    }
  });

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Forgot password</CardTitle>
        <CardDescription>We will ask Supabase to send a password reset link for your account.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
          <div className="space-y-2">
            <label className="text-sm text-slate-300" htmlFor="forgot-email">
              Email
            </label>
            <Input id="forgot-email" type="email" {...form.register('email')} />
          </div>
          <Button type="submit" className="w-full">
            Send reset link
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
