'use client';

import Link from 'next/link';
import { DatabaseZap, Menu, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@jostrix/ui';

const nav = [
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
  { href: '/security', label: 'Security' },
  { href: '/about', label: 'About' },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[#081019]/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] text-white">
            <DatabaseZap className="h-5 w-5" />
          </div>
          <div>
            <div className="font-semibold text-white">JoStrix</div>
            <div className="text-xs text-slate-400">Managed Redis / Valkey</div>
          </div>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm text-slate-300 transition hover:text-white">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link href="/login" className="text-sm text-slate-300 transition hover:text-white">
            Sign in
          </Link>
          <Link href="/signup">
            <Button size="sm">Start free</Button>
          </Link>
        </div>
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-slate-200 md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle menu"
        >
          {open ? <ShieldCheck className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open ? (
        <div className="border-t border-white/8 px-6 py-4 md:hidden">
          <div className="flex flex-col gap-4">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="text-sm text-slate-300">
                {item.label}
              </Link>
            ))}
            <div className="flex gap-3 pt-2">
              <Link href="/login" className="text-sm text-slate-300">
                Sign in
              </Link>
              <Link href="/signup" className="text-sm text-white">
                Start free
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
