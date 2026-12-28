import type { FastifyRequest } from 'fastify';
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
export declare function writeAuditLog(input: AuditInput): Promise<void>;
/** Records an action by the current caller, including where the request came from. */
export declare function auditRequest(request: FastifyRequest, input: Pick<AuditInput, 'action' | 'targetType' | 'targetId' | 'databaseId' | 'metadata'> & {
    /** Defaults to the caller's workspace. Admin actions name the affected workspace. */
    organizationId?: string;
}): Promise<void>;
export {};
//# sourceMappingURL=audit.d.ts.map