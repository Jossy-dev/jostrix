import { PrismaClient } from '#generated-client';
export const prisma = globalThis.__jostrixPrisma__ ??
    new PrismaClient({
        log: ['error', 'warn'],
    });
if (process.env.NODE_ENV !== 'production') {
    globalThis.__jostrixPrisma__ = prisma;
}
//# sourceMappingURL=client.js.map