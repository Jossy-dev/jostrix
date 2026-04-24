import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';
import { PublicShell } from '@/components/layout/public-shell';

const guides = [
  ['Quickstart', 'Create a project, provision a database, and connect in minutes.'],
  ['REST API', 'Use JoStrix as an authenticated HTTP data plane with safe commands.'],
  ['Redis compatibility', 'Understand the private runtime model and Redis-compatible engine.'],
  ['Billing and quotas', 'Understand plan limits, overages, and usage visibility.'],
];

export default function DocsPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-semibold text-white">Docs built for the first successful request.</h1>
          <p className="mt-4 text-lg text-slate-400">
            JoStrix documentation is beginner-friendly, but written with enough operational detail to stay
            credible for production teams.
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {guides.map(([title, description]) => (
            <Card key={title}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link
                  href={title === 'REST API' ? '/docs/rest-api' : title === 'Redis compatibility' ? '/docs/redis-compatibility' : '/docs'}
                  className="text-sm text-sky-300"
                >
                  Open guide
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
