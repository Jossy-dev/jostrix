import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-white/8 bg-[#081019]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">JoStrix</h3>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Managed Redis/Valkey for modern builders with a cleaner control plane and a direct path to
            production infrastructure.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-400">
          <Link href="/pricing">Pricing</Link>
          <Link href="/docs">Docs</Link>
          <Link href="/security">Security</Link>
          <Link href="/compare">Compare</Link>
          <Link href="/contact-sales">Contact sales</Link>
        </div>
      </div>
    </footer>
  );
}
