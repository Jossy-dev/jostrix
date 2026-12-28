'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  buttonClasses,
} from '@jostrix/ui';
import { Engine } from '@/components/marketing/engine';
import { AllowanceCard } from '@/components/usage/allowance-card';
import { useCan, useDatabases, useUsage, type DatabaseSummary } from '@/lib/queries';
import { getUsageAlert } from '@/lib/usage';
import { CreateDatabaseDialog, CreateDatabaseForm } from '../create-database';
import { DatabaseList } from '../database-list';
import { PageHeader } from '../page-header';
import { PanelSkeleton, QueryErrorCard, StatusBanner } from '../state-patterns';

const shownDatabases = 5;

/** Databases that are paused or failing come first, then the newest. */
function mostRelevant(databases: DatabaseSummary[]) {
  const needsAttention = (database: DatabaseSummary) =>
    database.status === 'FAILED' || database.status === 'PAUSED';
  return [...databases]
    .sort((a, b) => Number(needsAttention(b)) - Number(needsAttention(a)))
    .slice(0, shownDatabases);
}

export default function OverviewPage() {
  const databasesQuery = useDatabases();
  const usage = useUsage('24h', {}).data;
  const canCreate = useCan('database:write');
  const canCreateProject = useCan('project:write');
  const [isCreating, setIsCreating] = useState(false);
  const databases = databasesQuery.data?.items;
  const alert = usage ? getUsageAlert(usage) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        actions={
          canCreate && databases?.length ? (
            <Button onClick={() => setIsCreating(true)}>New database</Button>
          ) : null
        }
      />

      {alert ? (
        <StatusBanner
          {...alert}
          action={
            <Link
              href="/app/billing"
              className={buttonClasses({ size: 'sm', className: 'shrink-0' })}
            >
              See plans
            </Link>
          }
        />
      ) : null}

      {!databases ? (
        databasesQuery.isError ? (
          <QueryErrorCard
            title="Your databases could not be loaded"
            description={databasesQuery.error.message}
            onRetry={() => void databasesQuery.refetch()}
          />
        ) : (
          <PanelSkeleton lines={3} />
        )
      ) : databases.length === 0 ? (
        <Card className="first-db">
          <Engine compact />
          <CardHeader>
            <CardTitle>
              {canCreateProject ? 'Create your first database' : 'No databases yet'}
            </CardTitle>
            {canCreateProject ? (
              <CardDescription>It is usually ready in under a minute.</CardDescription>
            ) : (
              <CardDescription>
                Ask an owner or admin of this workspace to create one.
              </CardDescription>
            )}
          </CardHeader>
          {canCreateProject ? (
            <CardContent>
              <CreateDatabaseForm hint="The name of your app works well." />
            </CardContent>
          ) : null}
        </Card>
      ) : (
        <>
          <NextStep databases={databases} />
          <Card className="overflow-hidden border-line bg-surface">
            <CardHeader>
              <CardTitle>Databases</CardTitle>
            </CardHeader>
            <DatabaseList databases={mostRelevant(databases)} />
            {databases.length > shownDatabases ? (
              <Link
                href="/app/databases"
                className="flex h-12 items-center border-t border-line px-5 text-sm text-ink underline-offset-4 hover:underline"
              >
                See all {databases.length} databases
              </Link>
            ) : null}
          </Card>
        </>
      )}

      {usage && databases?.length ? <AllowanceCard report={usage} /> : null}
      {isCreating ? <CreateDatabaseDialog onClose={() => setIsCreating(false)} /> : null}
    </div>
  );
}

/** Guides a new workspace to its first command. Shows nothing once a database is in use. */
function NextStep({ databases }: { databases: DatabaseSummary[] }) {
  if (databases.some((database) => (database.commandCountMonth ?? 0) > 0)) {
    return null;
  }
  const next =
    databases.find((database) => database.status === 'READY') ??
    databases.find((database) => database.status === 'PROVISIONING');
  if (!next) {
    return null;
  }
  const isReady = next.status === 'READY';

  return (
    <StatusBanner
      title={isReady ? `Connect to ${next.name}` : `${next.name} is being set up`}
      description={
        isReady
          ? 'It has not received any commands this month.'
          : 'You can already copy the connection details.'
      }
      action={
        <Link
          href={`/app/databases/${next.id}`}
          className={buttonClasses({ size: 'sm', className: 'shrink-0' })}
        >
          {isReady ? 'Connect' : 'Open'}
        </Link>
      }
    />
  );
}
