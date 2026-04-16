import {
  PrismaClient,
  ProvisioningProvider,
} from '../src/generated/client/index.js';
import { defaultLaunchRegion, planCatalog, rolePermissions } from '@jostrix/config';

const prisma = new PrismaClient();

async function upsertPermissions() {
  const permissionIds = new Map<string, string>();
  const permissionKeys = Array.from(new Set(Object.values(rolePermissions).flat())) as string[];

  for (const permissionKey of permissionKeys) {
    const permission = await prisma.permissionDefinition.upsert({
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

async function upsertRoles(permissionIds: Map<string, string>) {
  for (const [roleKey, permissions] of Object.entries(rolePermissions) as Array<
    [keyof typeof rolePermissions, string[]]
  >) {
    const role = await prisma.roleDefinition.upsert({
      where: { key: roleKey },
      update: {
        label: roleKey.replace('_', ' '),
        description: `Built-in ${roleKey} role`,
      },
      create: {
        key: roleKey,
        label: roleKey.replace('_', ' '),
        description: `Built-in ${roleKey} role`,
      },
    });

    for (const permissionKey of permissions) {
      const permissionId = permissionIds.get(permissionKey);
      if (!permissionId) {
        continue;
      }

      await prisma.rolePermission.upsert({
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

async function upsertPlans() {
  const plans = Object.values(planCatalog) as Array<(typeof planCatalog)[keyof typeof planCatalog]>;

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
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

async function upsertDefaultRuntimeTopology() {
  const region = await prisma.databaseRegion.upsert({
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

  const existingHost = await prisma.deploymentHost.findFirst({
    where: {
      hostname: 'contabo-primary-1',
    },
  });

  if (existingHost) {
    await prisma.deploymentHost.update({
      where: { id: existingHost.id },
      data: {
        regionId: region.id,
        name: 'contabo-primary-1',
        publicAddress: '127.0.0.1',
        privateAddress: '127.0.0.1',
        provider: ProvisioningProvider.DOCKER,
        capacityCpu: 8,
        capacityMb: 16_384,
        isActive: true,
      },
    });
    return;
  }

  await prisma.deploymentHost.create({
    data: {
      regionId: region.id,
      name: 'contabo-primary-1',
      hostname: 'contabo-primary-1',
      publicAddress: '127.0.0.1',
      privateAddress: '127.0.0.1',
      provider: ProvisioningProvider.DOCKER,
      capacityCpu: 8,
      capacityMb: 16_384,
      isActive: true,
    },
  });
}

async function main() {
  const permissionIds = await upsertPermissions();
  await upsertRoles(permissionIds);
  await upsertPlans();
  await upsertDefaultRuntimeTopology();

  console.log('JoStrix database bootstrap complete.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
