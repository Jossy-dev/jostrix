import type { Metadata } from 'next';
import { EmailLinkForm } from '@/components/forms/email-link-form';
import { AuthShell } from '@/components/layout/public-shell';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Reset password',
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <EmailLinkForm purpose="reset" />
    </AuthShell>
  );
}
