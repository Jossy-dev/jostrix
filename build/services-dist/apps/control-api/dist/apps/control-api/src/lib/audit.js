import { prisma } from '@jostrix/db';
export async function writeAuditLog(input) {
    await prisma.auditLog.create({
        data: {
            organizationId: input.organizationId,
            action: input.action,
            targetType: input.targetType,
            targetId: input.targetId,
            ...(input.databaseId ? { databaseId: input.databaseId } : {}),
            ...(input.actorUserId ? { actorUserId: input.actorUserId } : {}),
            ...(input.metadata ? { metadata: input.metadata } : {}),
            ...(input.ipAddress ? { ipAddress: input.ipAddress } : {}),
            ...(input.userAgent ? { userAgent: input.userAgent } : {}),
        },
    });
}
/** Records an action by the current caller, including where the request came from. */
export function auditRequest(request, input) {
    const auth = request.requireAuth();
    return writeAuditLog({
        organizationId: auth.organizationId,
        ...input,
        actorUserId: auth.userId,
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
    });
}
//# sourceMappingURL=audit.js.map