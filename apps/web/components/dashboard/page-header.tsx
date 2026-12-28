'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export function PageHeader({
  title,
  back,
  badge,
  actions,
}: {
  title: string;
  back?: { href: string; label: string };
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  // Names such as a database's are only known in the browser, after the page's own title was set.
  useEffect(() => {
    document.title = `${title} · JoStrix`;
  }, [title]);

  return (
    <header className="workspace-title flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back ? (
          <Link
            href={back.href}
            className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {back.label}
          </Link>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 text-2xl [overflow-wrap:anywhere] font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
          {badge}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </header>
  );
}
