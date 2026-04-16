import { buildApp } from './app.js';
import { env } from './env.js';

const app = await buildApp();
await app.listen({
  port: env.RUNTIME_AGENT_LISTEN_PORT,
  host: env.RUNTIME_AGENT_LISTEN_HOST,
});
