import { prisma } from '@jostrix/db';

type AuditInput = {
  organizationId: string;
  action: string;
  targetType: string;
  targetId: string;
  databaseId?: string | undefined;
  actorUserId?: string | undefined;
  metadata?: unknown;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
};

export async function writeAuditLog(input: AuditInput) {
  await prisma.auditLog.create({
    data: {
      organizationId: input.organizationId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      ...(input.databaseId ? { databaseId: input.databaseId } : {}),
      ...(input.actorUserId ? { actorUserId: input.actorUserId } : {}),
      ...(input.metadata ? { metadata: input.metadata as never } : {}),
      ...(input.ipAddress ? { ipAddress: input.ipAddress } : {}),
      ...(input.userAgent ? { userAgent: input.userAgent } : {}),
    },
  });
}
