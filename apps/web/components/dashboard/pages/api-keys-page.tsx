'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiKeyScopes, type ApiKeyScope } from '@jostrix/config';
import { Button, Card, EmptyState } from '@jostrix/ui';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api';
import { useApiKeys, useCan, useMe, type ApiKeySummary } from '@/lib/queries';
import { formatDate } from '@/lib/utils';
import { CopyButton } from '../copy-button';
import { DataTable } from '../data-table';
import { ConfirmDialog, Dialog } from '../dialog';
import { NameForm } from '../name-form';
import { PageHeader } from '../page-header';
import { PanelSkeleton, QueryErrorCard } from '../state-patterns';

const scopeLabels: Record<ApiKeyScope, string> = {
  'projects:read': 'See projects',
  'projects:write': 'Create, rename and delete projects',
  'databases:read': 'See databases',
  'databases:write': 'Create databases, run commands and replace passwords',
  'databases:delete': 'Delete databases',
  'usage:read': 'See usage and billing',
};

export default function ApiKeysPage() {
  const isKnown = Boolean(useMe().data);
  const canManage = useCan('apikey:write');
  const query = useApiKeys();
  const [isCreating, setIsCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiKeySummary | null>(null);
  const queryClient = useQueryClient();
  const keys = query.data?.items;
  const createButton = <Button onClick={() => setIsCreating(true)}>New API key</Button>;

  if (isKnown && !canManage) {
    return (
      <div className="space-y-6">
        <PageHeader title="API keys" />
        <p className="text-sm text-muted">Your role cannot manage API keys. Ask an owner or admin.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="API keys" actions={keys?.length ? createButton : null} />
      <p className="max-w-2xl text-sm leading-6 text-muted">
        For scripts that manage projects and databases. To read and write data, use the password or REST token of a
        database.
      </p>

      {!keys ? (
        query.isError ? (
          <QueryErrorCard
            title="Your API keys could not be loaded"
            description={query.error.message}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <PanelSkeleton lines={2} />
        )
      ) : keys.length ? (
        <Card className="overflow-hidden border-line bg-surface">
          <DataTable
            caption="API keys"
            items={keys}
            emptyMessage="No API keys yet."
            minWidthClass="min-w-[640px]"
            columns={[
              {
                header: 'Name',
                render: (item) => (
                  <div>
                    <div className="font-medium text-ink">{item.name}</div>
                    <div className="font-mono text-xs text-muted">{item.prefix}…</div>
                  </div>
                ),
              },
              {
                header: 'Can',
                render: (item) => (
                  <ul className="text-xs leading-5">
                    {item.scopes.map((scope) => (
                      <li key={scope}>{scopeLabels[scope as ApiKeyScope] ?? scope}</li>
                    ))}
                  </ul>
                ),
              },
              { header: 'Last used', render: (item) => (item.lastUsedAt ? formatDate(item.lastUsedAt) : 'Never') },
              { header: 'Created', render: (item) => formatDate(item.createdAt) },
              {
                header: 'Actions',
                render: (item) => (
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={`Revoke ${item.name}`}
                    onClick={() => setRevoking(item)}
                  >
                    Revoke
                  </Button>
                ),
              },
            ]}
          />
        </Card>
      ) : (
        <EmptyState title="No API keys yet" action={createButton} />
      )}

      {isCreating ? <CreateApiKeyDialog onClose={() => setIsCreating(false)} /> : null}
      {revoking ? (
        <ConfirmDialog
          title={`Revoke ${revoking.name}?`}
          confirmLabel="Revoke key"
          busyLabel="Revoking…"
          danger
          onConfirm={async () => {
            await apiRequest(`/api-keys/${revoking.id}`, { method: 'DELETE' });
            toast.success(`${revoking.name} was revoked.`);
            await queryClient.invalidateQueries({ queryKey: ['api-keys'] });
          }}
          onClose={() => setRevoking(null)}
        >
          <p>Scripts that use this key stop working right away. This cannot be undone.</p>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}

function CreateApiKeyDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [scopes, setScopes] = useState<ApiKeyScope[]>([]);
  const [secret, setSecret] = useState<string | null>(null);

  async function create(name: string) {
    if (!scopes.length) {
      throw new Error('Choose at least one permission.');
    }
    const result = await apiRequest<{ secret: string }>('/api-keys', {
      method: 'POST',
      body: JSON.stringify({ name, scopes }),
    });
    setSecret(result.secret);
    void queryClient.invalidateQueries({ queryKey: ['api-keys'] });
  }

  if (secret) {
    return (
      <Dialog title="Save your API key" onClose={() => undefined}>
        <div className="mt-3 space-y-5 text-sm leading-6">
          <p>We cannot show it again.</p>
          <p className="break-all rounded-xl border border-line bg-inset p-3 font-mono text-ink">{secret}</p>
          <div className="flex justify-end gap-3">
            <CopyButton value={secret} label="Copy key" />
            <Button size="sm" onClick={onClose}>
              I saved it
            </Button>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title="New API key" onClose={onClose}>
      <div className="mt-5">
        <NameForm
          label="Name"
          placeholder="Deploy script"
          maxLength={64}
          submitLabel="Create key"
          busyLabel="Creating…"
          autoFocus
          onSubmit={create}
          onCancel={onClose}
        >
          <fieldset>
            <legend className="text-sm text-copy">This key can</legend>
            <div className="mt-2">
              {apiKeyScopes.map((scope) => (
                <label key={scope} className="flex min-h-10 items-center gap-3 text-sm text-copy">
                  <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0"
                    checked={scopes.includes(scope)}
                    onChange={() =>
                      setScopes((current) =>
                        current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope],
                      )
                    }
                  />
                  {scopeLabels[scope]}
                </label>
              ))}
            </div>
          </fieldset>
        </NameForm>
      </div>
    </Dialog>
  );
}
