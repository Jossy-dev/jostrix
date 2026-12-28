import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClasses } from '@jostrix/ui';
import { PublicShell } from '@/components/layout/public-shell';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <PublicShell>
      <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center gap-6 px-6">
        <div className="kicker">Error 404</div>
        <h1 className="text-3xl font-semibold text-ink">Page not found</h1>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className={buttonClasses()}>
            Go to the home page
          </Link>
          <Link href="/docs" className={buttonClasses({ variant: 'secondary' })}>
            Read the docs
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
