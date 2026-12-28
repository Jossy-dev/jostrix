import type { Metadata } from 'next';
import { ALLOWED_REDIS_COMMANDS } from '@jostrix/config';
import {
  CodeBlock,
  DocsLink,
  DocsPage,
  DocsSection,
  InlineCode,
} from '@/components/docs/docs-page';

export const metadata: Metadata = {
  alternates: { canonical: '/docs/rest-api' },
  title: 'REST API',
  description: 'Send Redis commands to a JoStrix database over HTTPS.',
};

const request = `curl -X POST "<rest-url>/get" \\
  -H "Authorization: Bearer <rest-token>" \\
  -H "Content-Type: application/json" \\
  -d '{"args":["greeting"]}'`;

const response = `{ "result": "hello", "command": "get", "durationMs": 0.41 }`;

const errors = [
  ['400', 'The command is not available, or has the wrong number of arguments.'],
  ['401', 'The token is missing, wrong or was replaced.'],
  ['402', 'The monthly allowance is used up.'],
  ['403', 'The database was suspended by JoStrix.'],
  ['409', 'The database is not ready.'],
  ['429', 'Too many requests per second for your plan. Wait a moment and try again.'],
];

export default function RestApiDocsPage() {
  return (
    <DocsPage path="/docs/rest-api" title="REST API">
      <DocsSection id="request" title="Send a command">
        <p>
          Add the command to the REST URL of your database and send its arguments, in order, as
          strings. You find the URL on the database page.
        </p>
        <CodeBlock label="Request" code={request} />
        <CodeBlock label="Response" code={response} />
        <p>
          Anyone with the token can read and change your data, so call the API from a server and not
          from a browser.
        </p>
      </DocsSection>
      <DocsSection id="commands" title="Available commands">
        <p className="font-mono text-sm text-ink">
          {ALLOWED_REDIS_COMMANDS.map((command) => command.toUpperCase()).join('  ')}
        </p>
        <p>
          An argument can have up to 16,384 characters. For other commands and larger values, use a{' '}
          <DocsLink href="/docs">Redis client</DocsLink>.
        </p>
      </DocsSection>
      <DocsSection id="errors" title="Errors">
        <p>
          Errors have a <InlineCode>message</InlineCode> and a <InlineCode>requestId</InlineCode> to
          give us if you need help.
        </p>
        <dl className="divide-y divide-line rounded-xl border border-line px-4 text-sm">
          {errors.map(([status, meaning]) => (
            <div key={status} className="flex gap-6 py-3">
              <dt className="font-mono text-ink">{status}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </DocsSection>
    </DocsPage>
  );
}
