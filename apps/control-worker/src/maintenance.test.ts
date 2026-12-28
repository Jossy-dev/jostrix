import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findOrganizations: vi.fn(),
  updateMany: vi.fn(),
  createLog: vi.fn(),
  setAccess: vi.fn(),
}));

vi.mock('@jostrix/db', () => {
  const tx = {
    organization: { findMany: mocks.findOrganizations },
    database: { updateMany: mocks.updateMany },
    auditLog: { create: mocks.createLog },
  };
  return {
    prisma: { ...tx, $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
  };
});
vi.mock('./provider.js', () => ({ provider: { setAccess: mocks.setAccess } }));
vi.mock('./metering.js', () => ({ sampleUsage: vi.fn() }));
vi.mock('./logger.js', () => ({ logger: { info: vi.fn(), warn: vi.fn() } }));

const { enforcePlans } = await import('./maintenance.js');

function workspaceWith(values: Record<string, unknown>) {
  mocks.findOrganizations.mockResolvedValue([
    {
      billingAccount: { planKey: 'free' },
      databases: [
        {
          id: 'db_1',
          organizationId: 'org_1',
          planKey: 'free',
          memoryMb: 64,
          bandwidthUsageMb: 0,
          deletedAt: null,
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

  it('logs nothing when another change got there first', async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    workspaceWith({ status: 'READY', suspensionReason: null, commandCountMonth: 500_000 });
    await enforcePlans();
    expect(mocks.createLog).not.toHaveBeenCalled();
  });
});
