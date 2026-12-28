'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@jostrix/ui';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api';
import { useCan, useMe } from '@/lib/queries';
import { NameForm } from '../name-form';
import { PageHeader } from '../page-header';
import { PanelSkeleton, QueryErrorCard } from '../state-patterns';

const roleLabels = { owner: 'Owner', admin: 'Admin', developer: 'Developer', billing_viewer: 'Billing viewer' };

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const query = useMe();
  const canRename = useCan('team:write');
  const user = query.data?.user;

  if (!user) {
    return query.isError ? (
      <QueryErrorCard
        title="Your settings could not be loaded"
        description={query.error.message}
        onRetry={() => void query.refetch()}
      />
    ) : (
      <PanelSkeleton lines={3} />
    );
  }

  async function save(path: string, name: string) {
    await apiRequest(path, { method: 'PATCH', body: JSON.stringify({ name }) });
    await queryClient.invalidateQueries({ queryKey: ['me'] });
    toast.success('Saved.');
  }

  return (
    <div className="settings-layout">
      <PageHeader title="Settings" />

      <Card className="border-line bg-surface">
        <CardHeader>
          <CardTitle>Your account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <NameForm
            key={`name-${user.name}`}
            label="Your name"
            initialName={user.name}
            maxLength={64}
            submitLabel="Save name"
            busyLabel="Saving…"
            requireChange
            onSubmit={(name) => save('/me', name)}
          />
          <div className="border-t border-line pt-6">
            <div className="text-sm text-copy">Email</div>
            <div className="mt-1 break-all text-sm text-ink">{user.email}</div>
          </div>
          <PasswordRow email={user.email} />
        </CardContent>
      </Card>

      <Card className="border-line bg-surface">
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {canRename ? (
            <NameForm
              key={`workspace-${user.organizationName}`}
              label="Workspace name"
              initialName={user.organizationName}
              maxLength={72}
              submitLabel="Save workspace name"
              busyLabel="Saving…"
              requireChange
              onSubmit={(name) => save('/workspace', name)}
            />
          ) : (
            <div>
              <div className="text-sm text-copy">Workspace name</div>
              <div className="mt-1 text-sm text-ink">{user.organizationName}</div>
            </div>
          )}
          <div className="border-t border-line pt-6">
            <div className="text-sm text-copy">Your role</div>
            <div className="mt-1 text-sm text-ink">{roleLabels[user.role]}</div>
          </div>
        </CardContent>
      </Card>

      <p className="text-sm leading-6 text-muted">
        To change your email or close your account,{' '}
        <a href="/contact" className="text-ink underline underline-offset-4">
          contact us
        </a>
        .
      </p>
    </div>
  );
}

function PasswordRow({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');

  async function sendLink() {
    setState('sending');
    try {
      await apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }), skipCsrf: true });
      setState('sent');
    } catch (error) {
      setState('idle');
      toast.error(error instanceof Error ? error.message : 'The email could not be sent. Try again.');
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
      <div className="text-sm text-copy" role="status">
        {state === 'sent' ? `We sent a link to ${email}. Open it to choose a new password.` : 'Password'}
      </div>
      {state === 'sent' ? null : (
        <Button variant="secondary" disabled={state === 'sending'} onClick={() => void sendLink()}>
          {state === 'sending' ? 'Sending…' : 'Change password by email'}
        </Button>
      )}
    </div>
  );
}
