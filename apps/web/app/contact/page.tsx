import type { Metadata } from 'next';
import { ContactForm } from '@/components/forms/contact-form';
import { PublicShell } from '@/components/layout/public-shell';

export const metadata: Metadata = {
  alternates: { canonical: '/contact' },
  title: 'Contact',
  description:
    'Contact JoStrix about your database, account, security or a custom plan. We reply by email.',
};

export default function ContactPage() {
  return (
    <PublicShell>
      <section className="wrap page-section split contact">
        <div>
          <div className="kicker">Support</div>
          <h1 className="page-title">Contact us</h1>
          <p className="mb-8 mt-4 text-lg text-copy">We reply by email.</p>
        </div>
        <ContactForm />
      </section>
    </PublicShell>
  );
}
