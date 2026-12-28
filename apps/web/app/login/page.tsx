import type { Metadata } from 'next';
import { AuthShell } from '@/components/layout/public-shell';
import { LoginForm } from '@/components/forms/login-form';
import { safeRedirect } from '@/lib/safe-redirect';

export const metadata: Metadata = { robots: { index: false, follow: false }, title: 'Sign in' };

const notices: Record<string, string> = {
  'link-expired':
    'That email link has expired or was already used. Sign in, or ask for a new link below.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; notice?: string }>;
}) {
  const { redirect, notice } = await searchParams;

  return (
    <AuthShell>
      <LoginForm
        redirectTo={safeRedirect(redirect)}
        notice={notice ? notices[notice] : undefined}
      />
    </AuthShell>
  );
}
