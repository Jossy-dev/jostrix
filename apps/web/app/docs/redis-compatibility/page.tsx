import type { Metadata } from 'next';
import { DocsLink, DocsPage, DocsSection, InlineCode } from '@/components/docs/docs-page';

export const metadata: Metadata = {
  alternates: { canonical: '/docs/redis-compatibility' },
  title: 'Redis compatibility and limits',
  description:
    'Which commands you can use, how your data is saved and backed up, and how plan limits work.',
};

export default function RedisCompatibilityPage() {
  return (
    <DocsPage path="/docs/redis-compatibility" title="Redis compatibility and limits">
      <DocsSection id="commands" title="Commands">
        <p>
          Databases run Valkey 8, which speaks the Redis protocol, so standard Redis clients work
          without changes. JoStrix manages the server for you, so administration commands such as{' '}
          <InlineCode>CONFIG</InlineCode>, <InlineCode>ACL</InlineCode> and{' '}
          <InlineCode>SHUTDOWN</InlineCode> are reserved for us. Databases run the core Valkey
          commands, without add-on modules such as RedisJSON or RediSearch.
        </p>
      </DocsSection>
      <DocsSection id="connections" title="Connections">
        <p>
          A database accepts up to 256 connections at a time, over TLS 1.2 or 1.3. Serverless
          functions can use the <DocsLink href="/docs/rest-api">REST API</DocsLink>, which needs no
          open connection.
        </p>
      </DocsSection>
      <DocsSection id="memory" title="Memory">
        <p>
          Each database has a fixed amount of memory that depends on your plan. When it is full,
          your existing keys stay in place, and new writes return an <InlineCode>OOM</InlineCode>{' '}
          error until there is room. For a cache, set an expiry on every key.
        </p>
      </DocsSection>
      <DocsSection id="durability" title="Durability and backups">
        <p>Writes are saved to disk every second, so your data is still there after a restart.</p>
        <p>
          Every database is also backed up once a day. Each copy is checked and kept for 14 days,
          then deleted. To restore one, <DocsLink href="/contact">contact us</DocsLink> with the
          name of the database and the date.
        </p>
      </DocsSection>
      <DocsSection id="allowance" title="Monthly allowance">
        <p>
          Every command counts, from Redis clients and over REST. Job queues such as BullMQ and
          Sidekiq keep sending commands while they wait for work, so one idle worker can use many
          commands in a month. A longer polling interval lowers this.
        </p>
        <p>
          Your data is always kept. When the allowance is used up, the databases in the workspace
          pause until the first day of the next month (UTC) or until you change plans. On the
          Usage-Based plan they keep running, and extra commands are charged.{' '}
          <DocsLink href="/pricing">Limits for each plan</DocsLink>
        </p>
      </DocsSection>
      <DocsSection id="region" title="Region">
        <p>Databases run in Montreal, Canada. Apps close to it get the shortest response times.</p>
      </DocsSection>
    </DocsPage>
  );
}
