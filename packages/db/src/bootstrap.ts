import { defaultLaunchRegion, planCatalog, rolePermissions } from '@jostrix/config';
import { prisma } from './client.js';
import { type PrismaClient, ProvisioningProvider } from '#generated-client';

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

let bootstrapPromise: Promise<ControlPlaneBootstrapState> | null = null;

async function upsertPermissions(client: PrismaClient) {
  const permissionIds = new Map<string, string>();
  const permissionKeys = Array.from(new Set(Object.values(rolePermissions).flat())) as string[];

  for (const permissionKey of permissionKeys) {
    const permission = await client.permissionDefinition.upsert({
      where: { key: permissionKey },
      update: {
        label: permissionKey,
        description: `Permission ${permissionKey}`,
      },
      create: {
        key: permissionKey,
        label: permissionKey,
        description: `Permission ${permissionKey}`,
      },
    });

    permissionIds.set(permissionKey, permission.id);
  }

  return permissionIds;
}

async function upsertRoles(client: PrismaClient, permissionIds: Map<string, string>) {
  for (const [roleKey, permissions] of Object.entries(rolePermissions) as [string, string[]][]) {
    const roleKeyString = String(roleKey);

    const role = await client.roleDefinition.upsert({
      where: { key: roleKeyString },
      update: {
        label: roleKeyString.replace('_', ' '),
        description: `Built-in ${roleKeyString} role`,
      },
      create: {
        key: roleKeyString,
        label: roleKeyString.replace('_', ' '),
        description: `Built-in ${roleKeyString} role`,
      },
    });

    for (const permissionKey of permissions) {
      const permissionId = permissionIds.get(permissionKey);
      if (!permissionId) {
        continue;
      }

      await client.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId,
        },
      });
    }
  }
}

async function upsertPlans(client: PrismaClient) {
  const plans = Object.values(planCatalog);

  for (const plan of plans) {
    await client.subscriptionPlan.upsert({
      where: { key: plan.key },
      update: {
        name: plan.name,
        description: plan.tagline,
        monthlyPriceUsd: plan.monthlyPriceUsd,
        storageMb: plan.storageMb,
        monthlyCommands: plan.monthlyCommands,
        monthlyBandwidthMb: plan.monthlyBandwidthMb,
        maxDatabases: plan.maxDatabases,
        restRps: plan.restRps,
      },
      create: {
        key: plan.key,
        name: plan.name,
        description: plan.tagline,
        monthlyPriceUsd: plan.monthlyPriceUsd,
        storageMb: plan.storageMb,
        monthlyCommands: plan.monthlyCommands,
        monthlyBandwidthMb: plan.monthlyBandwidthMb,
        maxDatabases: plan.maxDatabases,
        restRps: plan.restRps,
      },
    });
  }
}

export interface RuntimeHostSettings {
  /** Stable identifier of the machine that runs customer databases. */
  hostname: string;
  /** Memory that may be promised to customer databases on that machine. */
  capacityMb: number;
  capacityCpu: number;
}

const developmentHost: RuntimeHostSettings = { hostname: 'local', capacityMb: 8_192, capacityCpu: 4 };

async function upsertDefaultRuntimeTopology(client: PrismaClient, host: RuntimeHostSettings) {
  const region = await client.databaseRegion.upsert({
    where: { code: defaultLaunchRegion.code },
    update: {
      name: defaultLaunchRegion.name,
      provider: defaultLaunchRegion.provider,
      city: defaultLaunchRegion.city,
      country: defaultLaunchRegion.country,
    },
    create: {
      code: defaultLaunchRegion.code,
      name: defaultLaunchRegion.name,
      provider: defaultLaunchRegion.provider,
      city: defaultLaunchRegion.city,
      country: defaultLaunchRegion.country,
    },
  });

  const hostData = {
    regionId: region.id,
    name: host.hostname,
    provider: ProvisioningProvider.DOCKER,
    capacityCpu: host.capacityCpu,
    capacityMb: host.capacityMb,
    isActive: true,
  };
  const existingHost = await client.deploymentHost.findFirst({ where: { hostname: host.hostname } });

  if (existingHost) {
    await client.deploymentHost.update({ where: { id: existingHost.id }, data: hostData });
    return;
  }

  await client.deploymentHost.create({ data: { ...hostData, hostname: host.hostname } });
}

async function computeBootstrapState(client: PrismaClient): Promise<ControlPlaneBootstrapState> {
  // Keep these reads sequential to stay compatible with stricter Postgres pooler/proxy setups.
  const permissions = await client.permissionDefinition.count();
  const roles = await client.roleDefinition.count();
  const plans = await client.subscriptionPlan.count();
  const regions = await client.databaseRegion.count();
  const activeHosts = await client.deploymentHost.count({ where: { isActive: true } });

  const requiredPermissions = new Set(Object.values(rolePermissions).flat()).size;
  const requiredRoles = Object.keys(rolePermissions).length;
  const requiredPlans = Object.keys(planCatalog).length;

  return {
    ready:
      permissions >= requiredPermissions &&
      roles >= requiredRoles &&
      plans >= requiredPlans &&
      regions > 0 &&
      activeHosts > 0,
    permissions,
    roles,
    plans,
    regions,
    activeHosts,
    requiredPermissions,
    requiredRoles,
    requiredPlans,
    defaultRegionCode: defaultLaunchRegion.code,
  };
}

/** Creates or updates the roles, plans, region and host that the control plane depends on. */
export async function runControlPlaneBootstrap(
  client: PrismaClient = prisma,
  host: RuntimeHostSettings = developmentHost,
) {
  const permissionIds = await upsertPermissions(client);
  await upsertRoles(client, permissionIds);
  await upsertPlans(client);
  await upsertDefaultRuntimeTopology(client, host);
  return computeBootstrapState(client);
}

export async function readControlPlaneBootstrapState(client: PrismaClient = prisma) {
  return computeBootstrapState(client);
}

export async function ensureControlPlaneBootstrap(client: PrismaClient = prisma) {
  const ensureBootstrap = async () => {
    const currentState = await computeBootstrapState(client);
    if (currentState.ready) {
      return currentState;
    }

    return runControlPlaneBootstrap(client);
  };

  if (client !== prisma) {
    return ensureBootstrap();
  }

  bootstrapPromise ??= ensureBootstrap().catch((error: unknown) => {
    bootstrapPromise = null;
    throw error;
  });

  return bootstrapPromise;
}
