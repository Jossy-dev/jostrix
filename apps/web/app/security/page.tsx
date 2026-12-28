import type { Metadata } from 'next';
import { ShieldCheck, KeyRound, Users, CircleAlert } from 'lucide-react';
import Link from 'next/link';
import { PublicShell } from '@/components/layout/public-shell';

export const metadata: Metadata = {
  alternates: { canonical: '/security' },
  title: 'Security',
  description: 'How JoStrix isolates databases, stores credentials and protects accounts.',
};

const sections = [
  {
    title: 'Databases',
    points: [
      'Each database runs in its own container with its own memory limit.',
      'Connections need TLS 1.2 or 1.3. Unencrypted connections are refused.',
      'Commands for server administration are turned off.',
    ],
  },
  {
    title: 'Passwords and keys',
    points: [
      'REST tokens and API keys are stored only as hashes. Database passwords are stored encrypted.',
      'We show each of them once, when it is created.',
      'You can replace the password and token of a database at any time.',
      'API keys only get the permissions you choose.',
    ],
  },
  {
    title: 'Accounts',
    points: [
      'Supabase handles sign-in. JoStrix does not store your account password.',
      'Changes to projects, databases, keys and plans are recorded in an audit log you can read.',
    ],
  },
  {
    title: 'Not available',
    points: [
      'Backups of the data in your databases',
      'Two-factor sign-in',
      'IP allowlists and private networking',
    ],
  },
];

export default function SecurityPage() {
  return (
    <PublicShell>
      <div className="wrap security-page page-section">
        <div className="kicker">Data and access</div>
        <h1 className="page-title">Security</h1>
        {sections.map((section, i) => {
          const Icon = [ShieldCheck, KeyRound, Users, CircleAlert][i]!;
          return (
            <section key={section.title} className="security-row">
              <h2 className="flex items-center gap-3 text-xl font-semibold text-ink">
                <Icon size={22} className="text-accent" />
                {section.title}
              </h2>
              <ul className="list-disc space-y-2 pl-5 leading-7 text-copy">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          );
        })}
        <p className="mt-10 leading-7 text-copy">
          Found a security problem?{' '}
          <Link href="/contact" className="text-ink underline underline-offset-4">
            Tell us
          </Link>
          .
        </p>
      </div>
    </PublicShell>
  );
}
