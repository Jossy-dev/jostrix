import { runControlPlaneBootstrap } from './bootstrap.js';
import { prisma } from './client.js';
/** Applies reference data after migrations. Runs on every deploy, so it must stay idempotent. */
const host = process.env.RUNTIME_HOST_NAME
    ? {
        hostname: process.env.RUNTIME_HOST_NAME,
        capacityMb: Number(process.env.RUNTIME_HOST_CAPACITY_MB ?? 1024),
        capacityCpu: Number(process.env.RUNTIME_HOST_CAPACITY_CPU ?? 1),
    }
    : undefined;
try {
    const state = await runControlPlaneBootstrap(prisma, host);
    console.log(JSON.stringify({ message: 'Control plane bootstrap complete', ...state }));
}
finally {
    await prisma.$disconnect();
}
//# sourceMappingURL=bootstrap-cli.js.map