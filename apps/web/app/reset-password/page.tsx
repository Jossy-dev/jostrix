import { ResetPasswordForm } from '@/components/forms/reset-password-form';
import { PublicShell } from '@/components/layout/public-shell';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; token?: string; type?: string }>;
}) {
  const { token_hash, token, type } = await searchParams;

  return (
    <PublicShell>
      <section className="mx-auto flex min-h-[calc(100vh-180px)] max-w-7xl items-center justify-center px-6 py-20">
        <ResetPasswordForm tokenHash={token_hash ?? token ?? null} type={type ?? null} />
      </section>
    </PublicShell>
  );
}
