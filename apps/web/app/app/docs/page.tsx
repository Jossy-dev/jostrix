import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';

export default function AppDocsPage() {
  const links = [
    { href: '/docs', title: 'Quickstart', description: 'Provision a database and connect from code.' },
    { href: '/docs/rest-api', title: 'REST API', description: 'Command proxy semantics and token auth.' },
    {
      href: '/docs/redis-compatibility',
      title: 'Redis compatibility',
      description: 'Private runtime model and Redis-compatible engine notes.',
    },
    { href: '/security', title: 'Security', description: 'Platform safeguards and operating model.' },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {links.map((link) => (
        <Link key={link.href} href={link.href}>
          <Card>
            <CardHeader>
              <CardTitle>{link.title}</CardTitle>
              <CardDescription>{link.description}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0 text-sm text-sky-300">Open page</CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
