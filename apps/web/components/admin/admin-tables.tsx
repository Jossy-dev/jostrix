'use client';

import { planCatalog, type PlanKey } from '@jostrix/config';
import { Badge, Button } from '@jostrix/ui';
import {
  useAdminAction,
  useAdminList,
  type AdminDatabase,
  type AdminOrganization,
  type AdminUser,
} from '@/lib/admin';
import { formatCompactNumber, formatDate, formatDateTime, formatDecimal } from '@/lib/utils';
import { DataTable } from '@/components/dashboard/data-table';

const statusTones: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = {
  READY: 'success',
  PAUSED: 'warning',
  DELETING: 'warning',
  FAILED: 'danger',
};

function Primary({ title, detail }: { title: string; detail: string }) {
  return (
    <div>
      <div className="font-medium text-ink">{title}</div>
      <div className="text-xs text-muted">{detail}</div>
    </div>
  );
}

export function WorkspacesTable({ search }: { search: string }) {
  const { data, error } = useAdminList<AdminOrganization>('organizations', search);
  const action = useAdminAction();

  function changePlan(organization: AdminOrganization, planKey: PlanKey) {
    const plan = planCatalog[planKey];
    if (window.confirm(`Move ${organization.name} to the ${plan.name} plan?`)) {
      action.mutate({
        path: `/organizations/${organization.id}`,
        method: 'PATCH',
        body: { planKey },
        successMessage: `${organization.name} is now on the ${plan.name} plan.`,
      });
    }
  }

  return (
    <DataTable
      caption="Workspaces"
      items={data?.items}
      error={error}
      emptyMessage="No workspaces match."
      columns={[
        {
          header: 'Workspace',
          render: (item) => <Primary title={item.name} detail={item.ownerEmail ?? 'No owner'} />,
        },
        {
          header: 'Plan',
          render: (item) => (
            <select
              aria-label={`Plan for ${item.name}`}
              className="h-9 rounded-xl border border-line bg-selected px-3 text-ink"
              value={item.planKey}
              disabled={action.isPending}
              onChange={(event) => changePlan(item, event.target.value as PlanKey)}
            >
              {Object.values(planCatalog).map((plan) => (
                <option key={plan.key} value={plan.key}>
                  {plan.name}
                </option>
              ))}
            </select>
          ),
        },
        { header: 'Databases', render: (item) => item.databaseCount },
        {
          header: 'Commands this month',
          render: (item) =>
            `${formatCompactNumber(item.commands)} of ${formatCompactNumber(item.commandLimit)}`,
        },
        { header: 'Bandwidth', render: (item) => `${formatDecimal(item.bandwidthMb)} MB` },
        { header: 'Storage', render: (item) => `${formatDecimal(item.storageMb)} MB` },
        { header: 'Created', render: (item) => formatDate(item.createdAt) },
      ]}
    />
  );
}

export function DatabasesTable({ search }: { search: string }) {
  const { data, error } = useAdminList<AdminDatabase>('databases', search);
  const action = useAdminAction();

  function remove(database: AdminDatabase) {
    const answer = window.prompt(
      `This permanently deletes ${database.name} and all its data. Type the database name to confirm.`,
    );
    if (answer === database.name) {
      action.mutate({
        path: `/databases/${database.id}`,
        method: 'DELETE',
        successMessage: `${database.name} is being deleted.`,
      });
    }
  }

  return (
    <DataTable
      caption="Databases"
      items={data?.items}
      error={error}
      emptyMessage="No databases match."
      columns={[
        {
          header: 'Database',
          render: (item) => <Primary title={item.name} detail={item.organizationName} />,
        },
        {
          header: 'Status',
          render: (item) => (
            <Badge tone={statusTones[item.status] ?? 'neutral'}>
              {item.status.toLowerCase()}
              {item.suspensionReason ? ` (${item.suspensionReason.toLowerCase()})` : ''}
            </Badge>
          ),
        },
        {
          header: 'Commands this month',
          render: (item) => formatCompactNumber(item.commandCountMonth ?? 0),
        },
        {
          header: 'Storage',
          render: (item) => `${formatDecimal(item.storageUsageMb ?? 0)} of ${item.memoryMb} MB`,
        },
        {
          header: 'Last metered',
          render: (item) => (item.lastMeteredAt ? formatDateTime(item.lastMeteredAt) : 'Never'),
        },
        {
          header: 'Actions',
          render: (item) => {
            const isPaused = item.status === 'PAUSED';
            return (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={action.isPending || (!isPaused && item.status !== 'READY')}
                  onClick={() => {
                    if (
                      isPaused ||
                      window.confirm(`Suspend ${item.name}? Connected apps stop working until it is resumed.`)
                    ) {
                      action.mutate({
                        path: `/databases/${item.id}/${isPaused ? 'resume' : 'suspend'}`,
                        method: 'POST',
                        successMessage: `${item.name} was ${isPaused ? 'resumed' : 'suspended'}.`,
                      });
                    }
                  }}
                >
                  {isPaused ? 'Resume' : 'Suspend'}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={action.isPending || item.status === 'DELETING'}
                  onClick={() => remove(item)}
                >
                  Delete
                </Button>
              </div>
            );
          },
        },
      ]}
    />
  );
}

export function UsersTable({ search }: { search: string }) {
  const { data, error } = useAdminList<AdminUser>('users', search);
  const action = useAdminAction();

  return (
    <DataTable
      caption="Users"
      items={data?.items}
      error={error}
      emptyMessage="No users match."
      columns={[
        { header: 'User', render: (item) => <Primary title={item.name} detail={item.email} /> },
        { header: 'Workspace', render: (item) => item.organizationName ?? 'None' },
        {
          header: 'Status',
          render: (item) => (
            <div className="flex gap-2">
              {item.isAdmin ? <Badge tone="info">admin</Badge> : null}
              {item.disabled ? (
                <Badge tone="danger">disabled</Badge>
              ) : (
                <Badge tone={item.emailVerified ? 'success' : 'neutral'}>
                  {item.emailVerified ? 'active' : 'email not confirmed'}
                </Badge>
              )}
            </div>
          ),
        },
        {
          header: 'Last sign-in',
          render: (item) => (item.lastLoginAt ? formatDateTime(item.lastLoginAt) : 'Never'),
        },
        { header: 'Joined', render: (item) => formatDate(item.createdAt) },
        {
          header: 'Actions',
          render: (item) =>
            item.isAdmin ? null : (
              <Button
                size="sm"
                variant="secondary"
                disabled={action.isPending}
                onClick={() => {
                  if (item.disabled || window.confirm(`Disable ${item.email}? They can no longer sign in.`)) {
                    action.mutate({
                      path: `/users/${item.id}`,
                      method: 'PATCH',
                      body: { disabled: !item.disabled },
                      successMessage: `${item.email} was ${item.disabled ? 'enabled' : 'disabled'}.`,
                    });
                  }
                }}
              >
                {item.disabled ? 'Enable' : 'Disable'}
              </Button>
            ),
        },
      ]}
    />
  );
}
