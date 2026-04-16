import Link from 'next/link';
import { Button } from '@jostrix/ui';
import { PublicShell } from '@/components/layout/public-shell';

export default function ContactSalesPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-6 py-20">
        <h1 className="text-4xl font-semibold text-white">Contact sales</h1>
        <p className="mt-4 text-lg text-slate-400">
          Enterprise plans are designed for private networking, custom regions, and deeper support. Start
          with the MVP today and reach out when you want to shape the next phase with us.
        </p>
        <div className="mt-8 flex gap-3">
          <Link href="mailto:founders@jostrix.dev">
            <Button size="lg">Email founders@jostrix.dev</Button>
          </Link>
          <Link href="/signup">
            <Button variant="secondary" size="lg">
              Start free
            </Button>
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
