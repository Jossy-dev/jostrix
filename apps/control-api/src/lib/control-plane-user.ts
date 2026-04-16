import type { Membership, Organization, Prisma, User } from '@jostrix/db';
import { MembershipRole, prisma } from '@jostrix/db';
import type { SupabaseAuthUserProfile } from './supabase.js';
import { slugify } from './utils.js';

type MembershipWithOrganization = Membership & { organization: Organization };

function buildDefaultWorkspaceName(name: string) {
  const firstName = name.split(' ')[0]?.trim();
  return firstName ? `${firstName}'s Workspace` : 'My Workspace';
}

async function getNextOrganizationSlug(
  tx: Prisma.TransactionClient,
  organizationName: string,
) {
  const baseSlug = slugify(organizationName) || 'workspace';
  let candidate = baseSlug;
  let suffix = 2;

  while (
    await tx.organization.findUnique({
      where: { slug: candidate },
      select: { id: true },
    })
  ) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return candidate;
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

export async function ensureControlPlaneIdentity(
  authUser: SupabaseAuthUserProfile,
  options?: {
    desiredOrganizationName?: string | undefined;
    markLogin?: boolean | undefined;
  },
) {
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
      throw new Error('A JoStrix account already exists for this email under a different auth identity.');
    }

    if (!existing) {
      const organizationName =
        options?.desiredOrganizationName ??
        authUser.organizationName ??
        buildDefaultWorkspaceName(authUser.name);
      const organizationSlug = await getNextOrganizationSlug(tx, organizationName);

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

      const organization = await tx.organization.create({
        data: {
          slug: organizationSlug,
          name: organizationName,
        },
      });

      const membership = await tx.membership.create({
        data: {
          userId: createdUser.id,
          organizationId: organization.id,
          role: MembershipRole.OWNER,
        },
        include: {
          organization: true,
        },
      });

      await tx.billingAccount.create({
        data: {
          organizationId: organization.id,
          planKey: 'free',
          billingEmail: authUser.email,
        },
      });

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

    const organizationName =
      options?.desiredOrganizationName ??
      authUser.organizationName ??
      buildDefaultWorkspaceName(authUser.name);
    const organizationSlug = await getNextOrganizationSlug(tx, organizationName);
    const organization = await tx.organization.create({
      data: {
        slug: organizationSlug,
        name: organizationName,
      },
    });

    const createdMembership = await tx.membership.create({
      data: {
        userId: user.id,
        organizationId: organization.id,
        role: MembershipRole.OWNER,
      },
      include: {
        organization: true,
      },
    });

    await tx.billingAccount.create({
      data: {
        organizationId: organization.id,
        planKey: 'free',
        billingEmail: authUser.email,
      },
    });

    return {
      user,
      membership: createdMembership,
      created: false,
    };
  });
}
