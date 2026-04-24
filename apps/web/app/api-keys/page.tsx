'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@jostrix/ui';
import { CreateApiKeyForm } from '@/components/dashboard/create-api-key-form';
import { apiRequest } from '@/lib/api';
import { useApiKeys } from '../../lib/queries';
import { formatDate } from '../../lib/utils';
import { toast } from 'sonner';

export default function ApiKeysPage() {
  const { data } = useApiKeys();
  const queryClient = useQueryClient();

  async function revokeKey(id: string) {
    try {
      await apiRequest(`/api-keys/${id}`, {
        method: 'DELETE',
      });
      toast.success('API key revoked.');
      await queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to revoke key');
    }
  }

  return (
    <div className="space-y-6">
      <CreateApiKeyForm />
      {(data?.items ?? []).length ? (
        <div className="grid gap-4">
          {(data?.items ?? []).map((item) => (
            <Card key={String(item.id)}>
              <CardHeader>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <CardTitle>{String(item.name)}</CardTitle>
                    <CardDescription>{String(item.prefix)}••••</CardDescription>
                  </div>
                  <Button variant="secondary" onClick={() => void revokeKey(String(item.id))}>
                    Revoke
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0 text-sm text-slate-400">
                Created {formatDate(String(item.createdAt))}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No API keys yet"
          description="Create a key when you want to automate control-plane actions or use the REST interface from your own tooling."
        />
      )}
    </div>
  );
}
