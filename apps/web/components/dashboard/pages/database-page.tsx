'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardContent, CardHeader, CardTitle, buttonClasses } from '@jostrix/ui';
import { toast } from 'sonner';
import { AuditLogTable } from '@/components/audit/audit-log-table';
import { UsageBar } from '@/components/usage/usage-bar';
import { ApiError, apiRequest } from '@/lib/api';
import {
  forgetCredentials,
  recallCredentials,
  rememberCredentials,
  type NewCredentials,
} from '@/lib/new-credentials';
import { useAuditLogs, useCan, useDatabase, type DatabaseDetail } from '@/lib/queries';
import { formatDateTime, formatLatency, formatMegabytes, formatNumber } from '@/lib/utils';
import { CommandPanel } from '../command-panel';
import { ConnectPanel } from '../connect-panel';
import { DatabaseStatusBadge } from '../database-list';
import { ConfirmDialog } from '../dialog';
import { PageHeader } from '../page-header';
import { PanelSkeleton, QueryErrorCard, StatusBanner } from '../state-patterns';

const allDatabases = { href: '/app/databases', label: 'Databases' };

export default function DatabasePage() {
  const { databaseId } = useParams<{ databaseId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const query = useDatabase(databaseId);
  const canChange = useCan('database:write');
  const canDelete = useCan('database:delete');
  const [credentials, setCredentials] = useState<NewCredentials | null>(null);
  const [openDialog, setOpenDialog] = useState<'replace' | 'delete' | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const isGone = query.error instanceof ApiError && query.error.status === 404;
  const database = isGone ? undefined : query.data?.database;

  // Session storage can only be read in the browser.
  useEffect(() => setCredentials(recallCredentials(databaseId)), [databaseId]);

  if (!database) {
    if (isGone) {
      return (
        <div className="space-y-6">
          <PageHeader title="Database not found" back={allDatabases} />
          <p className="text-sm text-muted">It was deleted, or it belongs to another workspace.</p>
        </div>
      );
    }
    return query.isError ? (
      <QueryErrorCard
        title="This database could not be loaded"
        description={query.error.message}
        onRetry={() => void query.refetch()}
      />
    ) : (
      <PanelSkeleton lines={4} />
    );
  }

  const refresh = () => queryClient.invalidateQueries();

  async function runAction(path: string, successMessage: string) {
    setIsBusy(true);
    try {
      await apiRequest(`/databases/${databaseId}/${path}`, { method: 'POST' });
      toast.success(successMessage);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'That did not work. Try again.');
    } finally {
      await refresh();
      setIsBusy(false);
    }
  }

  async function checkHealth() {
    setIsBusy(true);
    try {
      const { health } = await apiRequest<{ health: { ok: boolean } }>(`/databases/${databaseId}/health-check`, {
        method: 'POST',
      });
      if (health.ok) {
        toast.success('The database is responding.');
      } else {
        toast.error('The database is not responding.');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The check did not work. Try again.');
    } finally {
      await refresh();
      setIsBusy(false);
    }
  }

  async function replaceCredentials() {
    const result = await apiRequest<{ credentials: NewCredentials }>(
      `/databases/${databaseId}/rotate-credentials`,
      { method: 'POST' },
    );
    rememberCredentials(databaseId, result.credentials);
    setCredentials(result.credentials);
    void refresh();
    window.scrollTo({ top: 0 });
  }

  async function remove() {
    await apiRequest(`/databases/${databaseId}`, { method: 'DELETE' });
    forgetCredentials(databaseId);
    toast.success(`${database?.name} is being deleted.`);
    router.replace('/app/databases');
    void refresh();
  }

  const isReady = database.status === 'READY';
  const isSettingUp = database.status === 'PROVISIONING';

  return (
    <div className="space-y-6">
      <PageHeader
        title={database.name}
        back={
          database.project
            ? { href: `/app/projects/${database.project.id}`, label: database.project.name }
            : allDatabases
        }
        badge={<DatabaseStatusBadge database={database} />}
      />

      <Notice
        database={database}
        canChange={canChange}
        isBusy={isBusy}
        onRetry={() => void runAction('retry', 'Trying again.')}
        onCheck={() => void checkHealth()}
      />

      {isReady || isSettingUp ? (
        <ConnectPanel
          database={database}
          credentials={credentials}
          canReplace={canChange && isReady}
          onReplace={() => setOpenDialog('replace')}
          onDismiss={() => {
            forgetCredentials(databaseId);
            setCredentials(null);
          }}
        />
      ) : null}

      {isReady && canChange ? <CommandPanel databaseId={databaseId} /> : null}
      {database.hasStarted ? <UsageCard database={database} /> : null}
      <ActivityCard databaseId={databaseId} />

      {canChange || canDelete ? (
        <Card className="border-line bg-surface">
          <CardHeader>
            <CardTitle>Manage</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-line">
            {canChange && isReady ? (
              <SettingRow
                title="Check status"
                detail={
                  database.lastHealthCheckAt ? `Last checked ${formatDateTime(database.lastHealthCheckAt)} UTC` : null
                }
                action={
                  <Button variant="secondary" disabled={isBusy} onClick={() => void checkHealth()}>
                    Check now
                  </Button>
                }
              />
            ) : null}
            {canChange && isReady ? (
              <SettingRow
                title="Replace password and REST token"
                detail="The current ones stop working."
                action={
                  <Button variant="secondary" onClick={() => setOpenDialog('replace')}>
                    Replace
                  </Button>
                }
              />
            ) : null}
            {canDelete ? (
              <SettingRow
                title="Delete database"
                detail="Removes the database and its data."
                action={
                  <Button
                    variant="danger"
                    disabled={database.status === 'DELETING'}
                    onClick={() => setOpenDialog('delete')}
                  >
                    Delete
                  </Button>
                }
              />
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {openDialog === 'replace' ? (
        <ConfirmDialog
          title="Replace password and REST token?"
          confirmLabel="Replace"
          busyLabel="Replacing…"
          danger
          onConfirm={replaceCredentials}
          onClose={() => setOpenDialog(null)}
        >
          <p>
            The current password and token stop working right away. Apps that use them fail until you give them the new
            ones.
          </p>
        </ConfirmDialog>
      ) : null}
      {openDialog === 'delete' ? (
        <ConfirmDialog
          title={`Delete ${database.name}?`}
          confirmLabel="Delete database"
          busyLabel="Deleting…"
          danger
          typeToConfirm={database.name}
          onConfirm={remove}
          onClose={() => setOpenDialog(null)}
        >
          <p>This removes the database and its data, and disconnects your apps. It cannot be undone.</p>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}

/** Explains any state other than ready, and what to do about it. */
function Notice({
  database,
  canChange,
  isBusy,
  onRetry,
  onCheck,
}: {
  database: DatabaseDetail;
  canChange: boolean;
  isBusy: boolean;
  onRetry: () => void;
  onCheck: () => void;
}) {
  switch (database.status) {
    case 'READY':
      return null;
    case 'PROVISIONING':
      return (
        <StatusBanner
          title="Setting up your database"
          description="This usually takes less than a minute. The page updates by itself."
        />
      );
    case 'DELETING':
      return <StatusBanner tone="warning" title="This database is being deleted" />;
    case 'PAUSED':
      return database.suspensionReason === 'QUOTA' ? (
        <StatusBanner
          tone="danger"
          title="Paused because this month's allowance is used up"
          description="Your data is kept. The database comes back next month, or sooner on a larger plan."
          action={
            <Link href="/app/billing" className={buttonClasses({ size: 'sm', className: 'shrink-0' })}>
              See plans
            </Link>
          }
        />
      ) : (
        <StatusBanner
          tone="danger"
          title="JoStrix support suspended this database"
          description="Your data is kept."
          action={
            <Link href="/contact" className={buttonClasses({ size: 'sm', className: 'shrink-0' })}>
              Contact us
            </Link>
          }
        />
      );
    default:
      return database.hasStarted ? (
        <StatusBanner
          tone="danger"
          title="This database is not responding"
          action={
            <div className="flex shrink-0 gap-3">
              {canChange ? (
                <Button size="sm" disabled={isBusy} onClick={onCheck}>
                  {isBusy ? 'Checking…' : 'Check again'}
                </Button>
              ) : null}
              <Link href="/contact" className={buttonClasses({ size: 'sm', variant: 'secondary' })}>
                Contact us
              </Link>
            </div>
          }
        />
      ) : (
        <StatusBanner
          tone="danger"
          title="This database could not be set up"
          description="Try again. If it keeps failing, contact us."
          action={
            <div className="flex shrink-0 gap-3">
              {canChange ? (
                <Button size="sm" disabled={isBusy} onClick={onRetry}>
                  {isBusy ? 'Starting…' : 'Try again'}
                </Button>
              ) : null}
              <Link href="/contact" className={buttonClasses({ size: 'sm', variant: 'secondary' })}>
                Contact us
              </Link>
            </div>
          }
        />
      );
  }
}

function UsageCard({ database }: { database: DatabaseDetail }) {
  const used = database.storageUsageMb ?? 0;
  const ratio = database.memoryMb > 0 ? used / database.memoryMb : 0;

  return (
    <Card className="border-line bg-surface">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle>This month</CardTitle>
        <Link
          href={`/app/usage?databaseId=${database.id}`}
          className="text-sm text-ink underline underline-offset-4"
        >
          Usage history
        </Link>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          <Figure label="Commands" value={formatNumber(database.commandCountMonth ?? 0)} />
          <Figure label="Bandwidth" value={formatMegabytes(database.bandwidthUsageMb ?? 0)} />
          <Figure label="Memory used" value={`${formatMegabytes(used)} of ${formatMegabytes(database.memoryMb)}`}>
            <UsageBar label="Memory used" ratio={ratio} className="mt-2" />
            {ratio >= 0.8 ? (
              <p className="mt-2 text-xs text-warning">When memory is full, new writes fail. Nothing is deleted.</p>
            ) : null}
          </Figure>
          <Figure label="p95 latency in the engine" value={formatLatency(database.p95LatencyMs)} />
        </dl>
      </CardContent>
    </Card>
  );
}

function Figure({ label, value, children }: { label: string; value: string; children?: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">
        {value}
        {children}
      </dd>
    </div>
  );
}

function ActivityCard({ databaseId }: { databaseId: string }) {
  const { data } = useAuditLogs({ databaseId }, 5);
  const items = data?.pages[0]?.items;

  if (!items?.length) {
    return null;
  }

  return (
    <Card className="overflow-hidden border-line bg-surface">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle>Activity</CardTitle>
        <Link
          href={`/app/audit-logs?databaseId=${databaseId}`}
          className="text-sm text-ink underline underline-offset-4"
        >
          Audit log
        </Link>
      </CardHeader>
      <AuditLogTable items={items} emptyMessage="" showDatabase={false} />
    </Card>
  );
}

function SettingRow({ title, detail, action }: { title: string; detail: string | null; action: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div>
        <div className="text-sm font-medium text-ink">{title}</div>
        {detail ? <div className="mt-1 text-sm text-muted">{detail}</div> : null}
      </div>
      {action}
    </div>
  );
}
