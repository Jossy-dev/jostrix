import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findAccount: vi.fn(),
  aggregate: vi.fn(),
  create: vi.fn(),
  enqueue: vi.fn(),
}));

vi.mock('@jostrix/db', () => {
  const client = {
    project: { findFirst: () => Promise.resolve({ id: 'project_1', environments: [] }) },
    billingAccount: { findUnique: mocks.findAccount },
    databaseRegion: { findUnique: () => Promise.resolve({ id: 'region_1' }) },
    deploymentHost: {
      findMany: () => Promise.resolve([{ id: 'host_1', capacityMb: 512, provider: 'DOCKER' }]),
    },
    database: {
      findUnique: () => Promise.resolve(null),
      count: () => Promise.resolve(0),
      aggregate: mocks.aggregate,
      create: mocks.create,
    },
    databaseCredential: { createMany: vi.fn() },
    provisioningTask: { create: () => Promise.resolve({ id: 'task_1' }) },
    $queryRaw: vi.fn(),
  };
  return {
    DatabaseStatus: { DELETING: 'DELETING' },
    encryptSecret: () => 'encrypted',
    prisma: { ...client, $transaction: (run: (tx: typeof client) => unknown) => run(client) },
  };
});
vi.mock('../../env.js', () => ({ env: { ENCRYPTION_KEY: 'key' } }));
vi.mock('../../lib/queue.js', () => ({ enqueueProvisioningTask: mocks.enqueue }));
vi.mock('../../lib/database-connections.js', () => ({ buildDatabaseConnectionBundle: vi.fn() }));

const { createDatabase } = await import('./service.js');

const input = {
  organizationId: 'org_1',
  projectId: 'project_1',
  name: 'cache',
  regionCode: 'ca-east-1',
  engine: 'VALKEY' as const,
};

describe('createDatabase', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.create.mockResolvedValue({ id: 'db_1' });
    mocks.aggregate.mockResolvedValue({ _sum: { memoryMb: null } });
  });

  it.each([
    ['free', 64],
    ['usage', 256],
    ['fixed', 256],
    ['enterprise', 256],
  ])('fits a database of the %s plan on an empty 512 MB server', async (planKey, memoryMb) => {
    mocks.findAccount.mockResolvedValue({ planKey });
    await createDatabase(input);
    expect(mocks.create.mock.calls[0]?.[0]).toMatchObject({ data: { planKey, memoryMb, hostId: 'host_1' } });
    expect(mocks.enqueue).toHaveBeenCalledWith('task_1');
  });

  it('refuses a database once the memory of the server is promised', async () => {
    mocks.findAccount.mockResolvedValue({ planKey: 'enterprise' });
    mocks.aggregate.mockResolvedValue({ _sum: { memoryMb: 320 } });
    await expect(createDatabase(input)).rejects.toMatchObject({ statusCode: 503 });
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
