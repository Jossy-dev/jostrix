import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/forms/reset-password-form';
import { AuthShell } from '@/components/layout/public-shell';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Choose a new password',
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; token?: string }>;
}) {
  const { token_hash, token } = await searchParams;

  return (
    <AuthShell>
      <ResetPasswordForm tokenHash={token_hash ?? token ?? null} />
    </AuthShell>
  );
}
