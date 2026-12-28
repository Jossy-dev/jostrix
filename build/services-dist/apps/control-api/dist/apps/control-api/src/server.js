import { ensureControlPlaneBootstrap, prisma } from '@jostrix/db';
import { buildApp } from './app.js';
import { env } from './env.js';
import { closeQueue } from './lib/queue.js';
await ensureControlPlaneBootstrap();
const app = await buildApp();
app.addHook('onClose', async () => {
    await closeQueue();
    await prisma.$disconnect();
});
for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
        void app.close().finally(() => process.exit(0));
    });
}
await app.listen({ port: env.CONTROL_API_LISTEN_PORT, host: env.CONTROL_API_LISTEN_HOST });
//# sourceMappingURL=server.js.map