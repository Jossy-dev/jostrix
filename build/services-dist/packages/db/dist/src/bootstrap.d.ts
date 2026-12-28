import { type PrismaClient } from '#generated-client';
export interface ControlPlaneBootstrapState {
    ready: boolean;
    permissions: number;
    roles: number;
    plans: number;
    regions: number;
    activeHosts: number;
    requiredPermissions: number;
    requiredRoles: number;
    requiredPlans: number;
    defaultRegionCode: string;
}
export interface RuntimeHostSettings {
    /** Stable identifier of the machine that runs customer databases. */
    hostname: string;
    /** Memory that may be promised to customer databases on that machine. */
    capacityMb: number;
    capacityCpu: number;
}
/** Creates or updates the roles, plans, region and host that the control plane depends on. */
export declare function runControlPlaneBootstrap(client?: PrismaClient, host?: RuntimeHostSettings): Promise<ControlPlaneBootstrapState>;
export declare function readControlPlaneBootstrapState(client?: PrismaClient): Promise<ControlPlaneBootstrapState>;
export declare function ensureControlPlaneBootstrap(client?: PrismaClient): Promise<ControlPlaneBootstrapState>;
//# sourceMappingURL=bootstrap.d.ts.map