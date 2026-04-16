export type Permission =
  | 'project:read'
  | 'project:write'
  | 'database:read'
  | 'database:write'
  | 'database:delete'
  | 'apikey:write'
  | 'billing:read'
  | 'billing:write'
  | 'team:write'
  | 'audit:read';

export type RoleKey = 'owner' | 'admin' | 'developer' | 'billing_viewer';

export const rolePermissions: Record<RoleKey, Permission[]> = {
  owner: [
    'project:read',
    'project:write',
    'database:read',
    'database:write',
    'database:delete',
    'apikey:write',
    'billing:read',
    'billing:write',
    'team:write',
    'audit:read',
  ],
  admin: [
    'project:read',
    'project:write',
    'database:read',
    'database:write',
    'database:delete',
    'apikey:write',
    'billing:read',
    'team:write',
    'audit:read',
  ],
  developer: ['project:read', 'database:read', 'database:write', 'apikey:write', 'audit:read'],
  billing_viewer: ['project:read', 'database:read', 'billing:read'],
};

export function hasPermission(role: RoleKey, permission: Permission) {
  return rolePermissions[role].includes(permission);
}
