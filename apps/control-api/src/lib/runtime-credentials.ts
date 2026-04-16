import { Redis } from 'ioredis';
import { logger } from './logger.js';

type RuntimeClient = Pick<Redis, 'call' | 'quit' | 'on'>;

export function createRuntimeAdminClient({
  databaseId,
  host,
  port,
  password,
}: {
  databaseId: string;
  host: string;
  port: number;
  password: string;
}) {
  const client = new Redis({
    host,
    port,
    password,
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableReadyCheck: false,
    connectTimeout: 5_000,
  });

  client.on('error', (error) => {
    logger.warn(
      {
        databaseId,
        error,
      },
      'Runtime Redis client emitted an error.',
    );
  });

  return client;
}

function canFallbackToConfig(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes('unknown command') ||
    message.includes('unsupported command') ||
    message.includes('wrong number of arguments')
  );
}

export async function rotateRuntimePassword(client: RuntimeClient, nextPassword: string) {
  try {
    await client.call('ACL', 'SETUSER', 'default', 'on', `>${nextPassword}`);
    return;
  } catch (error) {
    if (!canFallbackToConfig(error)) {
      throw error;
    }
  }

  await client.call('CONFIG', 'SET', 'requirepass', nextPassword);
}

export async function safeQuitRuntimeClient(client: Pick<RuntimeClient, 'quit'>) {
  try {
    await client.quit();
  } catch (error) {
    logger.debug({ error }, 'Ignoring runtime Redis client shutdown error.');
  }
}
