import { buildApp } from './app.js';
import { env } from './env.js';

const app = await buildApp();

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void app.close().finally(() => process.exit(0));
  });
}

await app.listen({ port: env.RUNTIME_AGENT_LISTEN_PORT, host: env.RUNTIME_AGENT_LISTEN_HOST });
