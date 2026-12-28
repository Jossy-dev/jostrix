import type { Metadata } from 'next';
import { DocsLink, DocsPage, DocsSection, InlineCode } from '@/components/docs/docs-page';

export const metadata: Metadata = {
  alternates: { canonical: '/docs/redis-compatibility' },
  title: 'Redis compatibility and limits',
  description:
    'Which commands work, how data is stored, and what happens when a database reaches a limit.',
};

export default function RedisCompatibilityPage() {
  return (
    <DocsPage path="/docs/redis-compatibility" title="Redis compatibility and limits">
      <DocsSection id="commands" title="Commands">
        <p>
          Databases run Valkey 8, which speaks the Redis protocol, so standard Redis clients work
          without changes. Commands for server administration, such as{' '}
          <InlineCode>CONFIG</InlineCode>, <InlineCode>ACL</InlineCode> and{' '}
          <InlineCode>SHUTDOWN</InlineCode>, are turned off. Redis modules such as RedisJSON and
          RediSearch are not included.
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
          writes fail with an <InlineCode>OOM</InlineCode> error and nothing is removed. For a
          cache, set an expiry on every key.
        </p>
      </DocsSection>
      <DocsSection id="durability" title="Durability and backups">
        <p>
          Writes are saved to disk every second, so a crash can lose about the last second. We do
          not keep backups of the data in your databases. Keep a copy of anything you cannot
          recreate.
        </p>
      </DocsSection>
      <DocsSection id="allowance" title="Monthly allowance">
        <p>
          Every command counts, from Redis clients and over REST. Job queues such as BullMQ and
          Sidekiq keep sending commands while they wait for work, so one idle worker can use many
          commands in a month. A longer polling interval lowers this.
        </p>
        <p>
          When the allowance is used up, the databases in the workspace are paused until the first
          day of the next month (UTC) or a plan change. On the Usage-Based plan, extra commands are
          charged instead. Paused databases keep their data.{' '}
          <DocsLink href="/pricing">Limits for each plan</DocsLink>
        </p>
      </DocsSection>
      <DocsSection id="region" title="Region">
        <p>Databases run in Montreal, Canada. Apps close to it get the shortest response times.</p>
      </DocsSection>
    </DocsPage>
  );
}
