import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findOrganizations: vi.fn(),
  updateMany: vi.fn(),
  createLog: vi.fn(),
  setAccess: vi.fn(),
  resizeDatabase: vi.fn(),
  update: vi.fn(),
}));

vi.mock('@jostrix/db', () => {
  const tx = {
    organization: { findMany: mocks.findOrganizations },
    database: { updateMany: mocks.updateMany, update: mocks.update },
    auditLog: { create: mocks.createLog },
  };
  return {
    prisma: { ...tx, $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
  };
});
vi.mock('./provider.js', () => ({ provider: { setAccess: mocks.setAccess, resizeDatabase: mocks.resizeDatabase } }));
vi.mock('./metering.js', () => ({ sampleUsage: vi.fn() }));
vi.mock('./logger.js', () => ({ logger: { info: vi.fn(), warn: vi.fn() } }));

const { enforcePlans } = await import('./maintenance.js');

function workspaceWith(values: Record<string, unknown>, planKey = 'free') {
  mocks.findOrganizations.mockResolvedValue([
    {
      billingAccount: { planKey },
      databases: [
        {
          id: 'db_1',
          organizationId: 'org_1',
          planKey: 'free',
          memoryMb: 64,
          bandwidthUsageMb: 0,
          deletedAt: null,
          commandCountMonth: 0,
          host: { capacityMb: 512 },
          ...values,
        },
      ],
    },
  ]);
}

describe('enforcePlans', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.updateMany.mockResolvedValue({ count: 1 });
  });

  it('tells the customer when the quota suspends a database', async () => {
    workspaceWith({ status: 'READY', suspensionReason: null, commandCountMonth: 500_000 });
    await enforcePlans();
    expect(mocks.setAccess).toHaveBeenCalledWith('db_1', false);
    expect(mocks.createLog).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org_1',
        databaseId: 'db_1',
        action: 'system.database_suspended',
      }) as unknown,
    });
  });

  it('logs the resume once there is allowance again', async () => {
    workspaceWith({ status: 'PAUSED', suspensionReason: 'QUOTA', commandCountMonth: 0 });
    await enforcePlans();
    expect(mocks.createLog.mock.calls[0]?.[0]).toMatchObject({
      data: { action: 'system.database_resumed' },
    });
  });

  it('grows a database after an upgrade only as far as its server allows', async () => {
    workspaceWith({ status: 'READY' }, 'enterprise');
    await enforcePlans();
    expect(mocks.resizeDatabase).toHaveBeenCalledWith('db_1', 256);
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: 'db_1' },
      data: { planKey: 'enterprise', memoryMb: 256 },
    });
  });

  it('leaves a database alone that already has the size its server allows', async () => {
    workspaceWith({ status: 'READY', planKey: 'enterprise', memoryMb: 256 }, 'enterprise');
    await enforcePlans();
    expect(mocks.resizeDatabase).not.toHaveBeenCalled();
  });

  it('logs nothing when another change got there first', async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    workspaceWith({ status: 'READY', suspensionReason: null, commandCountMonth: 500_000 });
    await enforcePlans();
    expect(mocks.createLog).not.toHaveBeenCalled();
  });
});
