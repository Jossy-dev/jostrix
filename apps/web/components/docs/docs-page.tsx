import type { ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@jostrix/ui';
import { CopyButton } from '@/components/dashboard/copy-button';
import { PublicShell } from '@/components/layout/public-shell';

const pages = [
  { href: '/docs', label: 'Quickstart' },
  { href: '/docs/redis-compatibility', label: 'Redis compatibility and limits' },
  { href: '/docs/rest-api', label: 'REST API' },
];

export function DocsPage({
  path,
  title,
  children,
}: {
  path: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <PublicShell>
      <div className="wrap manual grid grid-cols-1 gap-x-12 gap-y-8 py-10 md:grid-cols-[14rem_minmax(0,1fr)] md:py-14">
        <nav aria-label="Docs" className="flex flex-col md:sticky md:top-24 md:self-start">
          <div className="kicker mb-5">Documentation</div>
          {pages.map((page) => (
            <Link
              key={page.href}
              href={page.href}
              aria-current={page.href === path ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center border-l-2 pl-4 text-sm',
                page.href === path
                  ? 'border-accent text-ink'
                  : 'border-line text-muted hover:text-ink',
              )}
            >
              {page.label}
            </Link>
          ))}
        </nav>
        <article className="min-w-0 max-w-3xl space-y-10 leading-7 text-copy">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
          {children}
        </article>
      </div>
    </PublicShell>
  );
}

export function DocsSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <div className="code-window overflow-hidden rounded-xl border border-line bg-inset">
      <div className="flex items-center justify-between border-b border-line py-2 pl-4 pr-2 text-sm text-muted">
        {label}
        <CopyButton value={code} />
      </div>
      <pre
        tabIndex={0}
        aria-label={label}
        className="overflow-x-auto p-4 text-sm leading-6 text-ink"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function DocsLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-ink underline underline-offset-4">
      {children}
    </Link>
  );
}

export function InlineCode({ children }: { children: ReactNode }) {
  return <code className="rounded bg-selected px-1.5 py-0.5 text-sm text-ink">{children}</code>;
}
