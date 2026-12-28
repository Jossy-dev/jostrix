export type Permission = 'project:read' | 'project:write' | 'database:read' | 'database:write' | 'database:delete' | 'apikey:write' | 'billing:read' | 'billing:write' | 'team:write' | 'audit:read';
export type RoleKey = 'owner' | 'admin' | 'developer' | 'billing_viewer';
export declare const rolePermissions: Record<RoleKey, Permission[]>;
export declare function hasPermission(role: RoleKey, permission: Permission): boolean;
/** Scopes that can be granted to an API key, and the permissions each one unlocks. */
export declare const apiKeyScopePermissions: {
    readonly 'projects:read': readonly ["project:read"];
    readonly 'projects:write': readonly ["project:read", "project:write"];
    readonly 'databases:read': readonly ["database:read"];
    readonly 'databases:write': readonly ["database:read", "database:write"];
    readonly 'databases:delete': readonly ["database:read", "database:delete"];
    readonly 'usage:read': readonly ["database:read", "billing:read"];
};
export type ApiKeyScope = keyof typeof apiKeyScopePermissions;
export declare const apiKeyScopes: ApiKeyScope[];
export declare function scopesAllow(scopes: readonly string[], permission: Permission): boolean;
//# sourceMappingURL=rbac.d.ts.map