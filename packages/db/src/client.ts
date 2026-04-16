import { PrismaClient } from './generated/client/index.js';

declare global {
  // eslint-disable-next-line no-var
  var __jostrixPrisma__: PrismaClient | undefined;
}

export const prisma =
  globalThis.__jostrixPrisma__ ??
  new PrismaClient({
    log: ['error', 'warn'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__jostrixPrisma__ = prisma;
}
