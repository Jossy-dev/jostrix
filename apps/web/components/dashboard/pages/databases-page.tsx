'use client';

import { useState } from 'react';
import { Button, Card, EmptyState, Input } from '@jostrix/ui';
import { useCan, useDatabases, useProjects } from '@/lib/queries';
import { CreateDatabaseDialog } from '../create-database';
import { DatabaseList } from '../database-list';
import { PageHeader } from '../page-header';
import { PanelSkeleton, QueryErrorCard } from '../state-patterns';

/** Short lists are quicker to read than to search. */
const searchFrom = 10;

export default function DatabasesPage() {
  const query = useDatabases();
  const hasProjects = Boolean(useProjects().data?.items.length);
  const canCreateProject = useCan('project:write');
  const canCreate = useCan('database:write') && (hasProjects || canCreateProject);
  const [isCreating, setIsCreating] = useState(false);
  const [search, setSearch] = useState('');
  const databases = query.data?.items;
  const term = search.trim().toLowerCase();
  const matches = databases?.filter((item) => `${item.name} ${item.project?.name ?? ''}`.toLowerCase().includes(term));
  const createButton = canCreate ? <Button onClick={() => setIsCreating(true)}>New database</Button> : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Databases" actions={databases?.length ? createButton : null} />
      {!databases ? (
        query.isError ? (
          <QueryErrorCard
            title="Your databases could not be loaded"
            description={query.error.message}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <PanelSkeleton lines={3} />
        )
      ) : databases.length ? (
        <>
          {databases.length >= searchFrom ? (
            <Input
              type="search"
              aria-label="Search databases"
              placeholder="Search by database or project"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="max-w-sm"
            />
          ) : null}
          <Card className="overflow-hidden border-line bg-surface">
            <DatabaseList databases={matches ?? []} emptyMessage="No databases match." />
          </Card>
        </>
      ) : (
        <EmptyState title="No databases yet" action={createButton} />
      )}
      {isCreating ? <CreateDatabaseDialog onClose={() => setIsCreating(false)} /> : null}
    </div>
  );
}
