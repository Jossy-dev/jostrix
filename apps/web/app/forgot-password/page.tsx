import { ForgotPasswordForm } from '@/components/forms/forgot-password-form';
import { PublicShell } from '@/components/layout/public-shell';

export default function ForgotPasswordPage() {
  return (
    <PublicShell>
      <section className="mx-auto flex min-h-[calc(100vh-180px)] max-w-7xl items-center justify-center px-6 py-20">
        <ForgotPasswordForm />
      </section>
    </PublicShell>
  );
}
