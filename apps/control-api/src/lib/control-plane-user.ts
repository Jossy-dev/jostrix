import type { Prisma, User } from '@jostrix/db';
import { MembershipRole, prisma } from '@jostrix/db';
import { SupabaseAuthServiceError, type SupabaseAuthUserProfile } from './supabase.js';
import { uniqueSlug } from './slugs.js';

function buildDefaultWorkspaceName(name: string) {
  const firstName = name.split(' ')[0]?.trim();
  return firstName ? `${firstName}'s Workspace` : 'My Workspace';
}

/** Creates a workspace on the Free plan and makes the person its owner. */
async function createWorkspace(tx: Prisma.TransactionClient, userId: string, email: string, name: string) {
  const slug = await uniqueSlug(name, 'workspace', async (candidate) => {
    const taken = await tx.organization.findUnique({ where: { slug: candidate }, select: { id: true } });
    return taken !== null;
  });
  const organization = await tx.organization.create({ data: { slug, name } });
  const membership = await tx.membership.create({
    data: { userId, organizationId: organization.id, role: MembershipRole.OWNER },
    include: { organization: true },
  });
  await tx.billingAccount.create({
    data: { organizationId: organization.id, planKey: 'free', billingEmail: email },
  });
  return membership;
}

function includePrimaryMembership() {
  return {
    memberships: {
      include: {
        organization: true,
      },
      orderBy: {
        createdAt: 'asc' as const,
      },
      take: 1,
    },
  };
}

function resolveUserUpdates(existing: User, incoming: SupabaseAuthUserProfile, markLogin: boolean) {
  const updateData: {
    supabaseAuthUserId?: string;
    email?: string;
    emailNormalized?: string;
    name?: string;
    emailVerifiedAt?: Date | null;
    lastLoginAt?: Date;
  } = {};

  if (existing.supabaseAuthUserId !== incoming.id) {
    updateData.supabaseAuthUserId = incoming.id;
  }

  if (existing.email !== incoming.email) {
    updateData.email = incoming.email;
  }

  if (existing.emailNormalized !== incoming.emailNormalized) {
    updateData.emailNormalized = incoming.emailNormalized;
  }

  if (existing.name !== incoming.name) {
    updateData.name = incoming.name;
  }

  const existingVerifiedAt = existing.emailVerifiedAt?.toISOString() ?? null;
  const incomingVerifiedAt = incoming.emailVerifiedAt?.toISOString() ?? null;
  if (existingVerifiedAt !== incomingVerifiedAt) {
    updateData.emailVerifiedAt = incoming.emailVerifiedAt;
  }

  if (markLogin) {
    updateData.lastLoginAt = new Date();
  }

  return updateData;
}

interface IdentityOptions {
  desiredOrganizationName?: string | undefined;
  markLogin?: boolean | undefined;
}

function isUniqueViolation(error: unknown) {
  return error instanceof Error && 'code' in error && error.code === 'P2002';
}

export async function ensureControlPlaneIdentity(authUser: SupabaseAuthUserProfile, options?: IdentityOptions) {
  try {
    return await findOrCreateIdentity(authUser, options);
  } catch (error) {
    if (!isUniqueViolation(error)) {
      throw error;
    }
    // Another request took the same workspace address, or signed this person up, a moment earlier.
    return findOrCreateIdentity(authUser, options);
  }
}

function findOrCreateIdentity(authUser: SupabaseAuthUserProfile, options?: IdentityOptions) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.user.findFirst({
      where: {
        OR: [
          { supabaseAuthUserId: authUser.id },
          { emailNormalized: authUser.emailNormalized },
        ],
      },
      include: includePrimaryMembership(),
    });

    if (existing?.supabaseAuthUserId && existing.supabaseAuthUserId !== authUser.id) {
      throw new SupabaseAuthServiceError(
        'An account already exists for this email under a different sign-in. Contact us for help.',
        409,
      );
    }

    // Not 403: the sign-in form takes that as an email that still has to be confirmed.
    if (existing?.disabledAt) {
      throw new SupabaseAuthServiceError(
        'This account has been disabled. Contact us if you think this is a mistake.',
        423,
      );
    }

    const workspaceName =
      options?.desiredOrganizationName ?? authUser.organizationName ?? buildDefaultWorkspaceName(authUser.name);

    if (!existing) {
      const createdUser = await tx.user.create({
        data: {
          supabaseAuthUserId: authUser.id,
          email: authUser.email,
          emailNormalized: authUser.emailNormalized,
          name: authUser.name,
          emailVerifiedAt: authUser.emailVerifiedAt,
          ...(options?.markLogin ? { lastLoginAt: new Date() } : {}),
        },
      });

      const membership = await createWorkspace(tx, createdUser.id, authUser.email, workspaceName);

      return {
        user: createdUser,
        membership,
        created: true,
      };
    }

    const updateData = resolveUserUpdates(existing, authUser, Boolean(options?.markLogin));
    const user =
      Object.keys(updateData).length > 0
        ? await tx.user.update({
            where: { id: existing.id },
            data: updateData,
            include: includePrimaryMembership(),
          })
        : existing;

    const membership = user.memberships[0];
    if (membership) {
      return {
        user,
        membership,
        created: false,
      };
    }

    return {
      user,
      membership: await createWorkspace(tx, user.id, authUser.email, workspaceName),
      created: false,
    };
  });
}
