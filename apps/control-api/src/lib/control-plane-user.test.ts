import { describe, expect, it, vi } from 'vitest';

const findFirst = vi.fn();
const tx = {
  user: { findFirst, update: vi.fn(), create: vi.fn() },
  organization: { findUnique: vi.fn(), create: vi.fn() },
  membership: { create: vi.fn() },
  billingAccount: { create: vi.fn() },
};

vi.mock('@jostrix/db', () => ({
  MembershipRole: { OWNER: 'OWNER' },
  prisma: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
}));
vi.mock('./supabase.js', () => ({
  SupabaseAuthServiceError: class extends Error {
    constructor(
      message: string,
      readonly statusCode = 400,
    ) {
      super(message);
    }
  },
}));

const { ensureControlPlaneIdentity } = await import('./control-plane-user.js');
const authUser = {
  id: 'auth_1',
  email: 'ada@example.com',
  emailNormalized: 'ada@example.com',
  name: 'Ada',
  emailVerifiedAt: new Date(),
} as unknown as Parameters<typeof ensureControlPlaneIdentity>[0];

describe('ensureControlPlaneIdentity', () => {
  it.each([
    ['a disabled account', { supabaseAuthUserId: 'auth_1', disabledAt: new Date() }, 423],
    ['an account that belongs to another sign-in', { supabaseAuthUserId: 'auth_2', disabledAt: null }, 409],
  ])('refuses %s without changing it', async (_name, existing, statusCode) => {
    findFirst.mockResolvedValue(existing);
    await expect(ensureControlPlaneIdentity(authUser)).rejects.toMatchObject({ statusCode });
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it('tries again when another signup takes the same workspace address first', async () => {
    findFirst.mockResolvedValue(null);
    tx.user.create.mockResolvedValue({ id: 'user_1' });
    tx.organization.findUnique.mockResolvedValue(null);
    tx.organization.create
      .mockRejectedValueOnce(Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }))
      .mockResolvedValue({ id: 'org_1' });
    tx.membership.create.mockResolvedValue({ role: 'OWNER' });

    await expect(ensureControlPlaneIdentity(authUser)).resolves.toMatchObject({ created: true });
    expect(tx.organization.create).toHaveBeenCalledTimes(2);
    expect(tx.billingAccount.create).toHaveBeenCalledTimes(1);
  });
});
