import { PublicShell } from '@/components/layout/public-shell';
import { LoginForm } from '@/components/forms/login-form';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;

  return (
    <PublicShell>
      <section className="mx-auto flex min-h-[calc(100vh-180px)] max-w-7xl items-center justify-center px-6 py-20">
        <LoginForm redirectTo={redirect ?? '/app'} />
      </section>
    </PublicShell>
  );
}
