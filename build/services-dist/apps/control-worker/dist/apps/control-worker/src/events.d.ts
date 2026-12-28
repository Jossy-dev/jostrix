import type { Prisma } from '@jostrix/db';
export type SystemEvent = 'system.database_ready' | 'system.database_failed' | 'system.database_deleted' | 'system.database_suspended' | 'system.database_resumed';
/** Records something the service did by itself in the customer's audit log. */
export declare function recordDatabaseEvent(tx: Prisma.TransactionClient, database: {
    id: string;
    organizationId: string;
}, action: SystemEvent, metadata?: Prisma.InputJsonObject): Promise<void>;
/** Changes a database and records the event, unless something else changed its status first. */
export declare function transitionDatabase(tx: Prisma.TransactionClient, database: {
    id: string;
    organizationId: string;
}, change: Pick<Prisma.DatabaseUpdateManyArgs, 'data'> & {
    from: Prisma.DatabaseWhereInput;
}, action: SystemEvent, metadata?: Prisma.InputJsonObject): Promise<void>;
//# sourceMappingURL=events.d.ts.map