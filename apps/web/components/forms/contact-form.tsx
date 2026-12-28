'use client';

import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@jostrix/ui';
import { apiRequest } from '@/lib/api';
import type { MeResponse } from '@/lib/queries';
import { readCookie } from '@/lib/utils';
import { FormField } from './form-field';
import { Turnstile } from './turnstile';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(100, 'Use 100 characters or fewer.'),
  email: z.string().trim().email('Enter a valid email address.').max(254, 'This address is too long.'),
  company: z.string().trim().max(100, 'Use 100 characters or fewer.'),
  message: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters.')
    .max(4_000, 'Use 4,000 characters or fewer.'),
});

type FormValues = z.infer<typeof schema>;

export function ContactForm() {
  const settings = useQuery({
    queryKey: ['contact-settings'],
    queryFn: () => apiRequest<{ turnstileSiteKey: string | null }>('/contact'),
    staleTime: Infinity,
  });
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [isSent, setIsSent] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', company: '', message: '' },
  });
  const { errors, isSubmitting } = form.formState;

  // Saves signed-in people from typing what we already know.
  const { reset } = form;
  useEffect(() => {
    if (!readCookie('jostrix_csrf')) {
      return;
    }
    apiRequest<MeResponse>('/me').then(
      ({ user }) => reset({ name: user.name, email: user.email }, { keepDirtyValues: true }),
      () => undefined,
    );
  }, [reset]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await apiRequest('/contact', {
        method: 'POST',
        body: JSON.stringify({ ...values, turnstileToken: token }),
        skipCsrf: true,
      });
      setIsSent(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Your message could not be sent.');
      // The token is used up, so start a new check and keep what the visitor wrote.
      setToken(null);
      setAttempt((current) => current + 1);
    }
  });

  if (isSent) {
    return (
      <Notice title="Message sent">Thank you. We will reply to {form.getValues('email').trim()}.</Notice>
    );
  }
  if (settings.isError || settings.data?.turnstileSiteKey === null) {
    return <Notice title="The contact form is not available right now">Please try again later.</Notice>;
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form className="grid gap-5" noValidate onSubmit={(event) => void onSubmit(event)}>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="contact-name" label="Your name" error={errors.name?.message}>
              <Input
                id="contact-name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby="contact-name-error"
                {...form.register('name')}
              />
            </FormField>
            <FormField id="contact-company" label="Company (optional)" error={errors.company?.message}>
              <Input
                id="contact-company"
                autoComplete="organization"
                aria-invalid={Boolean(errors.company)}
                aria-describedby="contact-company-error"
                {...form.register('company')}
              />
            </FormField>
          </div>
          <FormField id="contact-email" label="Email" error={errors.email?.message}>
            <Input
              id="contact-email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby="contact-email-error"
              {...form.register('email')}
            />
          </FormField>
          <FormField id="contact-message" label="Message" error={errors.message?.message}>
            <textarea
              id="contact-message"
              rows={6}
              aria-invalid={Boolean(errors.message)}
              aria-describedby="contact-message-error"
              className="w-full rounded-xl border border-line bg-field px-3 py-2 text-sm leading-6 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              {...form.register('message')}
            />
          </FormField>
          {settings.data?.turnstileSiteKey ? (
            <Turnstile
              key={attempt}
              siteKey={settings.data.turnstileSiteKey}
              action="contact"
              onToken={setToken}
            />
          ) : (
            <div className="min-h-[65px]" />
          )}
          <Button type="submit" className="w-full" disabled={!token || isSubmitting}>
            {isSubmitting ? 'Sending…' : 'Send message'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="self-start" role="status">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{children}</CardDescription>
      </CardHeader>
    </Card>
  );
}
