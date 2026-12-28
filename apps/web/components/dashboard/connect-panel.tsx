'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@jostrix/ui';
import type { NewCredentials } from '@/lib/new-credentials';
import type { DatabaseDetail } from '@/lib/queries';
import { connectionSnippets } from '@/lib/snippets';
import { CopyButton } from './copy-button';
import { Snippets } from './snippets';
import { StatusBanner } from './state-patterns';

export function ConnectPanel({
  database,
  credentials,
  canReplace,
  onReplace,
  onDismiss,
}: {
  database: DatabaseDetail;
  /** Known only right after they were created. */
  credentials: NewCredentials | null;
  canReplace: boolean;
  onReplace: () => void;
  onDismiss: () => void;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const { rediss, redis, rest } = database.connections;
  const endpoint = rediss ?? redis;
  const Icon = isVisible ? EyeOff : Eye;

  if (!endpoint) {
    return null;
  }

  const snippets = connectionSnippets({
    endpoint,
    isTls: Boolean(rediss),
    restUrl: rest.url,
    password: credentials?.redisPassword ?? '<password>',
    token: credentials?.restToken ?? '<rest-token>',
  });
  const mask = '••••••••';
  const fields = [
    { label: 'Host', value: endpoint.host },
    { label: 'Port', value: String(endpoint.port) },
    { label: 'Username', value: 'default' },
    {
      label: 'Password',
      value: credentials?.redisPassword,
      shown: credentials
        ? isVisible
          ? credentials.redisPassword
          : mask
        : database.redisPasswordPreview,
    },
    { label: 'REST URL', value: rest.url },
    {
      label: 'REST token',
      value: credentials?.restToken,
      shown: credentials ? (isVisible ? credentials.restToken : mask) : database.tokenPreview,
    },
  ];

  return (
    <Card className="connect" data-new={Boolean(credentials)}>
      <CardHeader>
        <CardTitle>Connect</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {credentials ? (
          <StatusBanner
            tone="warning"
            title="Save the password and REST token now"
            description="We cannot show them again. The code below already contains them."
            action={
              <Button size="sm" variant="secondary" className="shrink-0" onClick={onDismiss}>
                I saved them
              </Button>
            }
          />
        ) : (
          <p className="text-sm leading-6 text-muted">
            Fill in the password you saved when you created this database.{' '}
            {canReplace ? (
              <button
                type="button"
                onClick={onReplace}
                className="text-ink underline underline-offset-4"
              >
                Lost it? Get a new one
              </button>
            ) : null}
          </p>
        )}
        <Snippets
          label="Ways to connect"
          snippets={snippets}
          secrets={[credentials?.redisPassword, credentials?.restToken]}
          hidden={Boolean(credentials) && !isVisible}
          toolbar={
            credentials ? (
              <Button
                variant="secondary"
                size="sm"
                className="gap-2"
                aria-pressed={isVisible}
                onClick={() => setIsVisible((current) => !current)}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {isVisible ? 'Hide secrets' : 'Show secrets'}
              </Button>
            ) : null
          }
        />
        <details className="text-sm" open={Boolean(credentials)}>
          <summary className="w-fit cursor-pointer rounded text-muted hover:text-ink">
            Host, port and other separate fields
          </summary>
          <dl className="mt-3 divide-y divide-line rounded-xl border border-line">
            {fields.map(({ label, value, shown }) => (
              <div
                key={label}
                className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2"
              >
                <dt className="w-28 shrink-0 text-muted">{label}</dt>
                <dd className="min-w-0 flex-1 break-all font-mono text-ink">
                  {shown ?? value ?? '–'}
                </dd>
                {value ? <CopyButton value={value} label="Copy" /> : null}
              </div>
            ))}
          </dl>
        </details>
      </CardContent>
    </Card>
  );
}
