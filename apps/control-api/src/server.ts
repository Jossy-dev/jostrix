import { ensureControlPlaneBootstrap } from '@jostrix/db';
import { buildApp } from './app.js';
import { env } from './env.js';

await ensureControlPlaneBootstrap();
const app = await buildApp();
await app.listen({
  port: env.CONTROL_API_LISTEN_PORT,
  host: env.CONTROL_API_LISTEN_HOST,
});
