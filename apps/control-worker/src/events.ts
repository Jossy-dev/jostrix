import type { Prisma } from '@jostrix/db';

export type SystemEvent =
  | 'system.database_ready'
  | 'system.database_failed'
  | 'system.database_deleted'
  | 'system.database_suspended'
  | 'system.database_resumed';

/** Records something the service did by itself in the customer's audit log. */
export async function recordDatabaseEvent(
  tx: Prisma.TransactionClient,
  database: { id: string; organizationId: string },
  action: SystemEvent,
  metadata?: Prisma.InputJsonObject,
) {
  await tx.auditLog.create({
    data: {
      organizationId: database.organizationId,
      databaseId: database.id,
      action,
      targetType: 'database',
      targetId: database.id,
      ...(metadata ? { metadata } : {}),
    },
  });
}

/** Changes a database and records the event, unless something else changed its status first. */
export async function transitionDatabase(
  tx: Prisma.TransactionClient,
  database: { id: string; organizationId: string },
  change: Pick<Prisma.DatabaseUpdateManyArgs, 'data'> & { from: Prisma.DatabaseWhereInput },
  action: SystemEvent,
  metadata?: Prisma.InputJsonObject,
) {
  const { count } = await tx.database.updateMany({
    where: { ...change.from, id: database.id },
    data: change.data,
  });
  if (count > 0) {
    await recordDatabaseEvent(tx, database, action, metadata);
  }
}
