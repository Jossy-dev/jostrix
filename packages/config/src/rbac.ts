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

/** Scopes that can be granted to an API key, and the permissions each one unlocks. */
export const apiKeyScopePermissions = {
  'projects:read': ['project:read'],
  'projects:write': ['project:read', 'project:write'],
  'databases:read': ['database:read'],
  'databases:write': ['database:read', 'database:write'],
  'databases:delete': ['database:read', 'database:delete'],
  'usage:read': ['database:read', 'billing:read'],
} as const satisfies Record<string, readonly Permission[]>;

export type ApiKeyScope = keyof typeof apiKeyScopePermissions;

export const apiKeyScopes = Object.keys(apiKeyScopePermissions) as ApiKeyScope[];

export function scopesAllow(scopes: readonly string[], permission: Permission) {
  return scopes.some((scope) => {
    const granted: readonly Permission[] | undefined = apiKeyScopePermissions[scope as ApiKeyScope];
    return granted?.includes(permission) ?? false;
  });
}
