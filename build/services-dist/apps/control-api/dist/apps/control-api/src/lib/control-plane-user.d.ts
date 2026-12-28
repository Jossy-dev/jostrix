import { type SupabaseAuthUserProfile } from './supabase.js';
interface IdentityOptions {
    desiredOrganizationName?: string | undefined;
    markLogin?: boolean | undefined;
}
export declare function ensureControlPlaneIdentity(authUser: SupabaseAuthUserProfile, options?: IdentityOptions): Promise<{
    user: {
        name: string;
        id: string;
        supabaseAuthUserId: string | null;
        email: string;
        emailNormalized: string;
        passwordHash: string | null;
        emailVerifiedAt: Date | null;
        lastLoginAt: Date | null;
        disabledAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    };
    membership: {
        organization: {
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            slug: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        organizationId: string;
        role: import("@jostrix/db").$Enums.MembershipRole;
    };
    created: boolean;
}>;
export {};
//# sourceMappingURL=control-plane-user.d.ts.map