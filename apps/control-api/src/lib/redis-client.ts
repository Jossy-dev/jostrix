import { Redis } from 'ioredis';
import { decryptSecret, prisma } from '@jostrix/db';
import { env } from '../env.js';
import { logger } from './logger.js';

const clients = new Map<string, InstanceType<typeof Redis>>();

export async function getDatabaseRedisClient(databaseId: string) {
  const database = await prisma.database.findUnique({
    where: { id: databaseId },
    include: {
      credentials: {
        where: {
          type: 'REDIS_PASSWORD',
          revokedAt: null,
        },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  if (!database || !database.endpointHost || !database.endpointPort) {
    throw new Error('Database is not ready for command execution.');
  }

  const credential = database.credentials[0];
  if (!credential?.secretCiphertext) {
    throw new Error('Database credential is missing.');
  }

  const cacheKey = `${database.id}:${credential.id}`;
  const cached = clients.get(cacheKey);
  if (cached) {
    return cached;
  }

  const password = decryptSecret(credential.secretCiphertext, env.ENCRYPTION_KEY);
  const client = new Redis({
    host: database.endpointHost,
    port: database.endpointPort,
    password,
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });

  client.on('error', (error) => {
    logger.warn(
      {
        databaseId,
        credentialId: credential.id,
        error,
      },
      'Cached database Redis client emitted an error.',
    );
  });

  await client.connect();
  clients.set(cacheKey, client);
  return client;
}

export async function destroyDatabaseRedisClients(databaseId: string) {
  const keys = Array.from(clients.keys()).filter((key) => key.startsWith(`${databaseId}:`));
  await Promise.all(
    keys.map(async (key) => {
      const client = clients.get(key);
      if (!client) {
        return;
      }
      clients.delete(key);
      try {
        await client.quit();
      } catch (error) {
        logger.debug({ key, error }, 'Ignoring cached Redis client shutdown error.');
      }
    }),
  );
}
