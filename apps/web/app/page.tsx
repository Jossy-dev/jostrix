import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Cable,
  ChartNoAxesCombined,
  Container,
  Globe,
  MapPin,
  Terminal,
  Check,
} from 'lucide-react';
import { siteUrl } from '@/lib/site';
import { planCatalog } from '@jostrix/config';
import { buttonClasses } from '@jostrix/ui';
import { AuthLinkRedirect } from '@/components/forms/auth-link-redirect';
import { PublicShell } from '@/components/layout/public-shell';
import { Engine } from '@/components/marketing/engine';
import { UseCases, CommandBudget } from '@/components/marketing/interactive-examples';
import { Snippets } from '@/components/dashboard/snippets';
import { planPrice } from '@/components/plans/plan-facts';
import { formatCompactNumber, formatMegabytes } from '@/lib/utils';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  title: { absolute: 'JoStrix · Managed Redis-compatible Valkey databases' },
  description:
    'Create a hosted Valkey database in Montreal. Connect with any Redis client over TLS or use the REST API over HTTPS. Start free without a credit card.',
};

const examples = [
  {
    key: 'node',
    label: 'Node.js',
    code: `import { Redis } from 'ioredis';

const db = new Redis(process.env.REDIS_URL);

await db.set('greeting', 'hello');
console.log(await db.get('greeting')); // hello
await db.quit();`,
  },
  {
    key: 'python',
    label: 'Python',
    code: `import os
import redis

db = redis.from_url(os.environ["REDIS_URL"],
                    decode_responses=True)
db.set("greeting", "hello")
print(db.get("greeting"))  # hello`,
  },
  {
    key: 'cli',
    label: 'redis-cli',
    code: `redis-cli -u "$REDIS_URL" SET greeting hello
redis-cli -u "$REDIS_URL" GET greeting
# hello`,
  },
  {
    key: 'rest',
    label: 'REST',
    code: `curl -X POST "$REST_URL/set" \\
  -H "Authorization: Bearer $REST_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"args":["greeting","hello"]}'`,
  },
];

const features = [
  {
    icon: Cable,
    title: 'Redis compatible',
    text: 'Keep your existing Redis client. Change the connection URL.',
    href: '/docs/redis-compatibility',
  },
  {
    icon: Globe,
    title: 'REST API',
    text: 'Run commands over HTTPS from edge and serverless functions.',
    href: '/docs/rest-api',
  },
  {
    icon: Container,
    title: 'Isolated by default',
    text: 'Each database has its own container, memory and password.',
    href: '/security',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Usage tracking',
    text: 'Check commands, bandwidth, memory and latency per database.',
    href: '/docs/redis-compatibility#allowance',
  },
];
const included = [
  ['Daily backups', 'Every database is backed up each day, and copies are kept for 14 days.'],
  ['Saved to disk', 'Writes are saved every second, so your data is still there after a restart.'],
  [
    'Encrypted connections',
    'Every connection uses TLS 1.2 or 1.3, from Redis clients and over REST.',
  ],
  [
    'Clear prices',
    'Free and Fixed plans have no overage charges. You can change plans at any time.',
  ],
];
const plans = [planCatalog.free, planCatalog.usage, planCatalog.fixed];
const free = planCatalog.free;
export default function HomePage() {
  return (
    <PublicShell>
      <AuthLinkRedirect />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              { '@type': 'WebSite', name: 'JoStrix', url: siteUrl },
              {
                '@type': 'WebApplication',
                name: 'JoStrix',
                url: siteUrl,
                applicationCategory: 'DeveloperApplication',
                operatingSystem: 'Web',
                description: metadata.description,
                offers: {
                  '@type': 'Offer',
                  name: 'Free',
                  price: free.monthlyPriceUsd,
                  priceCurrency: 'USD',
                  url: siteUrl + '/pricing',
                },
              },
            ],
          }),
        }}
      />
      <section className="hero">
        <div className="wrap hero-layout">
          <div className="hero-copy">
            <div className="kicker">Managed Valkey 8</div>
            <h1>
              Redis, without <br />
              the server<span>.</span>
            </h1>
            <p>
              Get a managed Valkey database and connect with the Redis client you already use, or
              send commands over HTTPS.
            </p>
            <div className="hero-actions">
              <Link href="/signup" className={buttonClasses({ size: 'lg' })}>
                Create a free database <ArrowRight size={18} />
              </Link>
              <Link href="/docs" className={buttonClasses({ size: 'lg', variant: 'secondary' })}>
                <BookOpen size={17} />
                Read the docs
              </Link>
            </div>
            <div className="free-note">
              <Check size={16} />
              <span>{formatCompactNumber(free.monthlyCommands)} commands per month free</span>
              <i />
              <span>No card needed</span>
            </div>
          </div>
          <Engine />
        </div>
      </section>
      <section aria-label="What you get" className="feature-strip">
        <div className="wrap">
          {features.map(({ icon: Icon, title, text, href }) => (
            <Link key={title} href={href}>
              <Icon aria-hidden size={25} strokeWidth={1.65} />
              <h2>{title}</h2>
              <p>{text}</p>
            </Link>
          ))}
        </div>
      </section>
      <UseCases />
      <section className="wrap page-section split demo">
        <div>
          <div className="kicker">Quickstart</div>
          <h2>Your first command</h2>
          <p>
            Copy your connection URL into <code>REDIS_URL</code>. For HTTPS, set{' '}
            <code>REST_URL</code> and <code>REST_TOKEN</code> instead.
          </p>
          <Link className="text-link" href="/docs">
            Open the quickstart <ArrowRight size={17} />
          </Link>
        </div>
        <div className="example">
          <Snippets label="Connection examples" snippets={examples} />
          <div className="example-caption">
            <Terminal size={17} /> Connection example
          </div>
        </div>
      </section>
      <CommandBudget allowance={free.monthlyCommands} />
      <section className="pricing-band">
        <div className="wrap page-section">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2>Monthly plans</h2>
            <Link href="/pricing" className="text-link">
              Compare all limits <ArrowRight size={17} />
            </Link>
          </div>
          <ul className="plan-list">
            {plans.map((plan) => (
              <li key={plan.key}>
                <h3>{plan.name}</h3>
                <strong>{planPrice(plan)}</strong>
                <span>{formatCompactNumber(plan.monthlyCommands)} commands</span>
                <span>
                  {plan.maxDatabases} databases · {formatMegabytes(plan.databaseMemoryMb)} each
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="wrap page-section split included">
        <div>
          <div className="kicker">On every plan</div>
          <h2>We look after the server</h2>
          <Link className="text-link" href="/security">
            How your data is protected <ArrowRight size={17} />
          </Link>
        </div>
        <dl>
          {included.map(([title, text]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="closing">
        <div className="wrap flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2>Start with {free.maxDatabases} free databases.</h2>
            <p className="mt-3 flex items-center gap-2 text-copy">
              <MapPin size={16} />
              Montreal, Canada · {formatMegabytes(free.databaseMemoryMb)} each
            </p>
          </div>
          <Link href="/signup" className={buttonClasses({ size: 'lg' })}>
            Create a free database <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
