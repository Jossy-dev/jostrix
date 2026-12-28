import { Redis } from 'ioredis';
import { RuntimeError } from './errors.js';

export interface RuntimeAddress {
  host: string;
  port: number;
  username: string;
  password: string;
  tls?: { rejectUnauthorized: boolean };
}

interface PooledConnection {
  client: Redis;
  ready: Promise<unknown>;
  lastUsedAt: number;
}

/** Keeps one multiplexed connection per database and closes it when idle. */
export class ConnectionPool {
  private readonly connections = new Map<string, PooledConnection>();
  private readonly sweeper: NodeJS.Timeout;

  constructor(
    private readonly resolveAddress: (databaseId: string) => Promise<RuntimeAddress>,
    private readonly idleTimeoutMs = 120_000,
  ) {
    this.sweeper = setInterval(() => this.closeIdle(), idleTimeoutMs / 2);
    this.sweeper.unref();
  }

  async get(databaseId: string): Promise<Redis> {
    const existing = this.connections.get(databaseId);
    if (existing) {
      existing.lastUsedAt = Date.now();
      await existing.ready;
      return existing.client;
    }

    const address = await this.resolveAddress(databaseId);

    // Another caller may have connected while the address was being resolved.
    if (this.connections.has(databaseId)) {
      return this.get(databaseId);
    }

    const client = new Redis({
      ...address,
      lazyConnect: true,
      connectTimeout: 5_000,
      commandTimeout: 10_000,
      maxRetriesPerRequest: 0,
      enableReadyCheck: false,
      // A dropped connection is replaced on the next request instead of retried forever.
      retryStrategy: () => null,
    });

    let lastError: Error | undefined;
    client.on('error', (error: Error) => {
      lastError = error;
    });
    client.on('end', () => {
      if (this.connections.get(databaseId)?.client === client) {
        this.connections.delete(databaseId);
      }
    });

    const ready = client.connect().catch((error: unknown) => {
      this.release(databaseId);
      throw new RuntimeError('RUNTIME_UNAVAILABLE', 'The database is not accepting connections.', {
        cause: lastError ?? error,
      });
    });

    this.connections.set(databaseId, { client, ready, lastUsedAt: Date.now() });
    await ready;
    return client;
  }

  release(databaseId: string) {
    const connection = this.connections.get(databaseId);
    this.connections.delete(databaseId);
    connection?.client.disconnect();
  }

  close() {
    clearInterval(this.sweeper);
    for (const databaseId of [...this.connections.keys()]) {
      this.release(databaseId);
    }
  }

  private closeIdle() {
    const cutoff = Date.now() - this.idleTimeoutMs;
    for (const [databaseId, connection] of this.connections) {
      if (connection.lastUsedAt < cutoff) {
        this.release(databaseId);
      }
    }
  }
}
