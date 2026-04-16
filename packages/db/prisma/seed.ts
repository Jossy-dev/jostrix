import { PrismaClient, ProvisioningProvider } from '../src/generated/client/index.js';
import { defaultLaunchRegion, planCatalog, rolePermissions } from '@jostrix/config';

const prisma = new PrismaClient();

async function main() {
  await prisma.rolePermission.deleteMany();
  await prisma.permissionDefinition.deleteMany();
  await prisma.roleDefinition.deleteMany();
  await prisma.invoiceLineItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.billingAccount.deleteMany();
  await prisma.aPIKey.deleteMany();
  await prisma.databaseCredential.deleteMany();
  await prisma.usageRollup.deleteMany();
  await prisma.usageEvent.deleteMany();
  await prisma.provisioningTask.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.backupSnapshot.deleteMany();
  await prisma.iPAllowlistEntry.deleteMany();
  await prisma.database.deleteMany();
  await prisma.environment.deleteMany();
  await prisma.project.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await prisma.deploymentHost.deleteMany();
  await prisma.databaseRegion.deleteMany();

  const permissionRecords = new Map<string, string>();
  const permissionKeys = Array.from(new Set(Object.values(rolePermissions).flat())) as string[];
  for (const permission of permissionKeys) {
    const created = await prisma.permissionDefinition.create({
      data: {
        key: permission,
        label: permission,
        description: `Permission ${permission}`,
      },
    });
    permissionRecords.set(permission, created.id);
  }

  for (const [roleKey, permissions] of Object.entries(rolePermissions) as Array<
    [keyof typeof rolePermissions, string[]]
  >) {
    const role = await prisma.roleDefinition.create({
      data: {
        key: roleKey,
        label: roleKey.replace('_', ' '),
        description: `Built-in ${roleKey} role`,
      },
    });

    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({
        roleId: role.id,
        permissionId: permissionRecords.get(permission)!,
      })),
    });
  }

  const plans = Object.values(planCatalog) as Array<(typeof planCatalog)[keyof typeof planCatalog]>;
  for (const plan of plans) {
    await prisma.subscriptionPlan.create({
      data: {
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

  const region = await prisma.databaseRegion.create({
    data: {
      code: defaultLaunchRegion.code,
      name: defaultLaunchRegion.name,
      provider: defaultLaunchRegion.provider,
      city: defaultLaunchRegion.city,
      country: defaultLaunchRegion.country,
    },
  });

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
    },
  });

  console.log('Seeded JoStrix control-plane metadata.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
