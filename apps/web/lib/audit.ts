import { planCatalog, type PlanKey } from '@jostrix/config';

export interface AuditLogEntry {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  database: { id: string; name: string | null } | null;
  actor: { type: 'user' | 'support' | 'system'; name: string | null };
  ipAddress: string | null;
  createdAt: string;
  metadata: unknown;
}

export const auditTargetTypes = [
  { value: 'database', label: 'Databases' },
  { value: 'project', label: 'Projects' },
  { value: 'apikey', label: 'API keys' },
  { value: 'organization', label: 'Workspace and plan' },
  { value: 'user', label: 'Members' },
] as const;

export type AuditTargetType = (typeof auditTargetTypes)[number]['value'];

export interface AuditLogFilters {
  targetType?: AuditTargetType;
  databaseId?: string;
}

const labels: Record<string, string> = {
  'project.created': 'Project created',
  'project.renamed': 'Project renamed',
  'project.deleted': 'Project deleted',
  'organization.renamed': 'Workspace renamed',
  'billing.plan_changed': 'Plan changed',
  'database.created': 'Database requested',
  'database.creation_retried': 'Database setup tried again',
  'database.deletion_requested': 'Database deletion requested',
  'database.credentials_rotated': 'Password and token replaced',
  'apikey.created': 'API key created',
  'apikey.revoked': 'API key revoked',
  'admin.plan_changed': 'Plan changed',
  'system.plan_changed': 'Plan changed',
  'admin.database_suspended': 'Database suspended',
  'admin.database_resumed': 'Database resumed',
  'admin.database_deleted': 'Database deletion requested',
  'admin.user_disabled': 'Member disabled',
  'admin.user_enabled': 'Member enabled',
  'system.database_ready': 'Database ready',
  'system.database_failed': 'Database setup failed',
  'system.database_deleted': 'Database deleted',
  'system.database_suspended': 'Database suspended',
  'system.database_resumed': 'Database resumed',
};

function humanize(action: string) {
  const words = (action.split('.').at(-1) ?? action).replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function planName(key: unknown) {
  return planCatalog[key as PlanKey]?.name ?? String(key);
}

/** Turns a stored event into words. Unknown events stay readable. */
export function describeAuditEvent({ action, metadata }: Pick<AuditLogEntry, 'action' | 'metadata'>) {
  const data = (metadata ?? {}) as Record<string, unknown>;
  const title =
    action === 'system.database_failed' && data.operation === 'DELETE_DATABASE'
      ? 'Database deletion failed'
      : (labels[action] ?? humanize(action));

  let detail: string | null = null;
  if (action.endsWith('.plan_changed')) {
    detail = `${planName(data.from)} to ${planName(data.to)}`;
  } else if (action === 'system.database_suspended') {
    detail = 'Monthly allowance used up';
  } else if (action === 'system.database_resumed') {
    detail = 'Allowance available again';
  } else if (!action.startsWith('database.') && typeof data.name === 'string') {
    // Database events already have the name in their own column.
    detail = data.name;
  }

  return { title, detail };
}

export function describeActor({ type, name }: AuditLogEntry['actor']) {
  if (type === 'system') {
    return 'JoStrix';
  }
  return type === 'support' ? 'JoStrix support' : (name ?? 'Former member');
}
