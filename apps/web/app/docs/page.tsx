import type { Metadata } from 'next';
import { DocsLink, DocsPage, DocsSection, InlineCode } from '@/components/docs/docs-page';
import { Snippets } from '@/components/dashboard/snippets';
import { connectionSnippets } from '@/lib/snippets';

export const metadata: Metadata = {
  alternates: { canonical: '/docs' },
  title: 'Quickstart',
  description: 'Create a JoStrix database and connect with redis-cli, Node.js, Python or REST.',
};

const snippets = connectionSnippets({
  endpoint: { host: '<host>', port: '<port>' },
  isTls: true,
  restUrl: '<rest-url>',
  password: '<password>',
  token: '<rest-token>',
});

export default function QuickstartPage() {
  return (
    <DocsPage path="/docs" title="Quickstart">
      <DocsSection id="create" title="1. Create a database">
        <p>
          <DocsLink href="/signup">Create an account</DocsLink>, confirm your email and enter a name
          for your first database. It is usually ready in under a minute.
        </p>
      </DocsSection>
      <DocsSection id="save" title="2. Save the password and REST token">
        <p>
          They are shown once, on the page of the new database. If you lose them, choose{' '}
          <strong className="font-medium text-ink">Replace password and REST token</strong> on that
          page. The old ones then stop working.
        </p>
      </DocsSection>
      <DocsSection id="connect" title="3. Connect">
        <p>The database page has this code with your own values filled in.</p>
        <Snippets label="Ways to connect" snippets={snippets} />
        <p>
          The address starts with <InlineCode>rediss://</InlineCode>, with two s, because
          connections are encrypted. Unencrypted connections are refused.
        </p>
      </DocsSection>
      <DocsSection id="problems" title="If it does not connect">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            A timeout or a closed connection often means that the address starts with{' '}
            <InlineCode>redis://</InlineCode> instead of <InlineCode>rediss://</InlineCode>.
          </li>
          <li>
            <InlineCode>WRONGPASS</InlineCode> means that the password is wrong or was replaced.
          </li>
          <li>
            If the database is paused, the dashboard says why. See{' '}
            <DocsLink href="/docs/redis-compatibility#allowance">monthly allowance</DocsLink>.
          </li>
        </ul>
        <p>
          Still stuck? <DocsLink href="/contact">Contact us</DocsLink>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
