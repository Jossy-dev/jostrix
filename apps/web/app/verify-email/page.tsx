import type { Metadata } from 'next';
import { VerifyEmailCard } from '@/components/forms/verify-email-card';
import { AuthShell } from '@/components/layout/public-shell';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Confirm email',
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; token?: string; type?: string; email?: string }>;
}) {
  const { token_hash, token, type, email } = await searchParams;

  return (
    <AuthShell>
      <VerifyEmailCard
        tokenHash={token_hash ?? token ?? null}
        type={type ?? null}
        email={email ?? null}
      />
    </AuthShell>
  );
}
