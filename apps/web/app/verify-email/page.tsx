import { VerifyEmailCard } from '@/components/forms/verify-email-card';
import { PublicShell } from '@/components/layout/public-shell';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; token?: string; type?: string; email?: string }>;
}) {
  const { token_hash, token, type, email } = await searchParams;

  return (
    <PublicShell>
      <section className="mx-auto flex min-h-[calc(100vh-180px)] max-w-7xl items-center justify-center px-6 py-20">
        <VerifyEmailCard tokenHash={token_hash ?? token ?? null} type={type ?? null} email={email ?? null} />
      </section>
    </PublicShell>
  );
}
