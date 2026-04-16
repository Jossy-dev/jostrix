import { PublicShell } from '@/components/layout/public-shell';
import { SignupForm } from '@/components/forms/signup-form';

export default function SignupPage() {
  return (
    <PublicShell>
      <section className="mx-auto flex min-h-[calc(100vh-180px)] max-w-7xl items-center justify-center px-6 py-20">
        <SignupForm />
      </section>
    </PublicShell>
  );
}
