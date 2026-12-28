import type { FastifyRequest } from 'fastify';
import { prisma } from '@jostrix/db';

interface AuditInput {
  organizationId: string;
  action: string;
  targetType: string;
  targetId: string;
  databaseId?: string | undefined;
  actorUserId?: string | undefined;
  metadata?: unknown;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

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

/** Records an action by the current caller, including where the request came from. */
export function auditRequest(
  request: FastifyRequest,
  input: Pick<AuditInput, 'action' | 'targetType' | 'targetId' | 'databaseId' | 'metadata'> & {
    /** Defaults to the caller's workspace. Admin actions name the affected workspace. */
    organizationId?: string;
  },
) {
  const auth = request.requireAuth();
  return writeAuditLog({
    organizationId: auth.organizationId,
    ...input,
    actorUserId: auth.userId,
    ipAddress: request.ip,
    userAgent: request.headers['user-agent'],
  });
}
