import type { FastifyPluginAsync } from 'fastify';
import { type Permission, type RoleKey } from '@jostrix/config';
import type { SupabaseAuthUserProfile } from '../lib/supabase.js';
export declare const apiKeyPrefix = "jxa_";
export declare const restTokenPrefix = "jxrt_";
export interface AuthContext {
    userId: string;
    organizationId: string;
    role: RoleKey;
    authMethod: 'cookie' | 'accessToken' | 'apiKey';
    /** Set only for API keys, which are limited to these scopes. */
    scopes?: string[];
    /** Operates the whole service. Never true for API keys. */
    isAdmin: boolean;
}
declare module 'fastify' {
    interface FastifyRequest {
        auth: AuthContext | null;
        /** Returns the caller or rejects with 401. */
        requireAuth: () => AuthContext;
        /** Returns the caller if they hold the permission; also checks CSRF for changes. */
        authorize: (permission: Permission) => AuthContext;
        /** Returns the caller if they operate the service; also checks CSRF for changes. */
        requireAdmin: () => AuthContext;
        assertCsrf: () => void;
    }
}
/** Admin rights need a verified address, otherwise anyone could sign up with an admin's email. */
export declare function isServiceAdmin(user: Pick<SupabaseAuthUserProfile, 'emailNormalized' | 'emailVerifiedAt'>): boolean;
export declare const authPlugin: FastifyPluginAsync;
//# sourceMappingURL=auth.d.ts.map