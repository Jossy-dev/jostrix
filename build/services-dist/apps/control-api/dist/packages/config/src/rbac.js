export const rolePermissions = {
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
export function hasPermission(role, permission) {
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
};
export const apiKeyScopes = Object.keys(apiKeyScopePermissions);
export function scopesAllow(scopes, permission) {
    return scopes.some((scope) => {
        const granted = apiKeyScopePermissions[scope];
        return granted?.includes(permission) ?? false;
    });
}
//# sourceMappingURL=rbac.js.map