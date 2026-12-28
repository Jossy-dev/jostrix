/** Records something the service did by itself in the customer's audit log. */
export async function recordDatabaseEvent(tx, database, action, metadata) {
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
export async function transitionDatabase(tx, database, change, action, metadata) {
    const { count } = await tx.database.updateMany({
        where: { ...change.from, id: database.id },
        data: change.data,
    });
    if (count > 0) {
        await recordDatabaseEvent(tx, database, action, metadata);
    }
}
//# sourceMappingURL=events.js.map