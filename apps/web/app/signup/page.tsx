import type { Metadata } from 'next';
import { AuthShell } from '@/components/layout/public-shell';
import { SignupForm } from '@/components/forms/signup-form';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Create account',
};

export default function SignupPage() {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  );
}
