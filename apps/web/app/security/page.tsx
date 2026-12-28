import type { Metadata } from 'next';
import {
  ArrowRight,
  Check,
  Container,
  DatabaseBackup,
  KeyRound,
  LockKeyhole,
  MapPin,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { buttonClasses } from '@jostrix/ui';
import { PublicShell } from '@/components/layout/public-shell';

export const metadata: Metadata = {
  alternates: { canonical: '/security' },
  title: 'Security',
  description:
    'How JoStrix protects your data: isolated databases, encrypted connections, daily backups and hashed keys.',
};

const facts = [
  { icon: LockKeyhole, value: 'TLS 1.2 and 1.3', label: 'on every connection' },
  { icon: Container, value: 'One container', label: 'for each database' },
  { icon: DatabaseBackup, value: 'Daily backups', label: 'kept for 14 days' },
  { icon: MapPin, value: 'Montreal, Canada', label: 'where databases run' },
];

const sections = [
  {
    icon: Container,
    title: 'Isolated databases',
    intro: 'Your database has a space of its own on our servers.',
    points: [
      'Its own container, memory limit and password',
      'Runs without root access, on a read-only system',
      'Server administration is reserved for JoStrix',
    ],
  },
  {
    icon: DatabaseBackup,
    title: 'Data protection',
    intro: 'Your data is saved as you work and copied every day.',
    points: [
      'Writes are saved to disk every second',
      'Every database is backed up daily',
      'Each backup is checked before it is stored',
    ],
  },
  {
    icon: KeyRound,
    title: 'Passwords and keys',
    intro: 'You decide who can connect and what each key can do.',
    points: [
      'REST tokens and API keys are stored as hashes',
      'Database passwords are encrypted with AES‑256',
      'Replace a password or token whenever you like',
      'Give each API key only the permissions it needs',
    ],
  },
  {
    icon: Users,
    title: 'Accounts',
    intro: 'Sign-in is protected, and changes leave a record.',
    points: [
      'Sign-in is handled by Supabase Auth',
      'Secure session cookies and limits on repeated attempts',
      'An audit log of changes to projects, databases, keys and plans',
    ],
  },
];

export default function SecurityPage() {
  return (
    <PublicShell>
      <div className="wrap page-section security-page">
        <header>
          <div className="kicker">Security</div>
          <h1 className="page-title">Your data, protected at every step</h1>
          <p>
            JoStrix encrypts connections, keeps every database separate and backs up your data each
            day. It is all included, on every plan.
          </p>
        </header>

        <dl className="security-facts">
          {facts.map(({ icon: Icon, value, label }) => (
            <div key={value}>
              <Icon aria-hidden size={22} strokeWidth={1.65} />
              <dt>{value}</dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>

        <div className="security-grid">
          {sections.map(({ icon: Icon, title, intro, points }) => (
            <section key={title}>
              <span className="security-icon">
                <Icon aria-hidden size={22} strokeWidth={1.65} />
              </span>
              <h2>{title}</h2>
              <p>{intro}</p>
              <ul>
                {points.map((point) => (
                  <li key={point}>
                    <Check aria-hidden size={17} />
                    {point}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section className="security-report">
          <div>
            <h2>Report a security issue</h2>
            <p>Send us the details and how to reproduce it. Reports go straight to our team.</p>
          </div>
          <Link href="/contact" className={buttonClasses({ size: 'lg', variant: 'secondary' })}>
            Contact us <ArrowRight size={18} />
          </Link>
        </section>
      </div>
    </PublicShell>
  );
}
