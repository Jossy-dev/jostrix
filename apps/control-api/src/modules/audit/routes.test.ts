import Fastify from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const findMany = vi.hoisted(() => vi.fn());
vi.mock('@jostrix/db', () => ({ prisma: { auditLog: { findMany } } }));

const { auditRoutes } = await import('./routes.js');

const entry = (id: string, action: string) => ({
  id,
  action,
  targetType: 'database',
  targetId: 'db_1',
  databaseId: 'db_1',
  database: { name: 'sessions' },
  actorUser: { name: 'Ada' },
  ipAddress: '203.0.113.7',
  createdAt: new Date('2026-12-11T10:00:00.000Z'),
  metadata: null,
});

async function list(url: string) {
  const app = Fastify();
  app.decorateRequest('authorize', () => ({ organizationId: 'org_1' }) as never);
  await app.register(auditRoutes);
  return (await app.inject(url)).json<{ items: Record<string, unknown>[]; nextCursor: string | null }>();
}

describe('GET /audit-logs', () => {
  beforeEach(() => findMany.mockReset());

  it('hides which administrator acted and from where', async () => {
    findMany.mockResolvedValue([
      entry('1', 'admin.database_suspended'),
      entry('2', 'system.database_suspended'),
      entry('3', 'database.created'),
    ]);
    const { items } = await list('/audit-logs');
    expect(items.map(({ actor, ipAddress }) => ({ actor, ipAddress }))).toEqual([
      { actor: { type: 'support', name: null }, ipAddress: null },
      { actor: { type: 'system', name: null }, ipAddress: null },
      { actor: { type: 'user', name: 'Ada' }, ipAddress: '203.0.113.7' },
    ]);
  });

  it('pages through entries and keeps filters inside the workspace', async () => {
    findMany.mockResolvedValue(['1', '2', '3'].map((id) => entry(id, 'database.created')));
    const { items, nextCursor } = await list('/audit-logs?limit=2&databaseId=db_1&cursor=0');
    expect(items).toHaveLength(2);
    expect(nextCursor).toBe('2');
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: 'org_1', databaseId: 'db_1' },
        cursor: { id: '0' },
        skip: 1,
        take: 3,
      }),
    );
  });
});
