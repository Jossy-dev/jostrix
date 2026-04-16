'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@jostrix/ui';
import { apiRequest } from '@/lib/api';
import { toast } from 'sonner';

export function CreateApiKeyForm() {
  const [name, setName] = useState('CI deploy key');
  const [scopes, setScopes] = useState('projects:read,databases:write');
  const [submitting, setSubmitting] = useState(false);
  const queryClient = useQueryClient();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await apiRequest<{ secret: string }>('/api-keys', {
        method: 'POST',
        body: JSON.stringify({
          name,
          scopes: scopes.split(',').map((value) => value.trim()).filter(Boolean),
        }),
      });
      toast.success('API key created. Secret shown once.');
      toast.message(result.secret);
      await queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to create API key');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create API key</CardTitle>
        <CardDescription>Use API keys for CI, backends, or scripted control-plane access.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
          <Input value={name} onChange={(event) => setName(event.target.value)} />
          <Input value={scopes} onChange={(event) => setScopes(event.target.value)} />
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create API key'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
