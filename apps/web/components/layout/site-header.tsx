'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, X } from 'lucide-react';
import { buttonClasses, cn } from '@jostrix/ui';
import { sessionStartedEvent } from '@/lib/api';
import { readCookie } from '@/lib/utils';

import { Brand } from './brand';
import { ThemeSwitch } from './theme';

const nav = [
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
  { href: '/security', label: 'Security' },
  { href: '/contact', label: 'Contact' },
];

export function SiteHeader() {
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);

  // The page itself is the same for everyone, so this is only known in the browser.
  useEffect(() => {
    const readSession = () => setIsSignedIn(Boolean(readCookie('jostrix_csrf')));
    readSession();
    setIsOpen(false);
    window.addEventListener(sessionStartedEvent, readSession);
    return () => window.removeEventListener(sessionStartedEvent, readSession);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    function dismiss(event: Event) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [isOpen]);

  const accountLinks = isSignedIn ? (
    <Link href="/app" className={buttonClasses({ size: 'sm' })}>
      Dashboard
    </Link>
  ) : (
    <>
      <Link href="/login" className={buttonClasses({ size: 'sm', variant: 'ghost' })}>
        Sign in
      </Link>
      <Link href="/signup" className={buttonClasses({ size: 'sm' })}>
        Start free <ArrowRight size={16} aria-hidden />
      </Link>
    </>
  );
  const navLinks = nav.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={pathname === item.href ? 'page' : undefined}
      className={cn(
        'flex h-11 items-center text-sm transition hover:text-ink',
        pathname.startsWith(item.href) ? 'text-ink' : 'text-copy',
      )}
    >
      {item.label}
    </Link>
  ));

  return (
    <header
      ref={header}
      className="site-head sticky top-0 z-50 border-b border-line bg-nav"
      onKeyDown={(event) => {
        if (isOpen && event.key === 'Escape') {
          trigger.current?.focus();
          setIsOpen(false);
        }
      }}
    >
      <div className="wrap flex items-center justify-between py-3">
        <Link href="/" className="flex h-11 items-center">
          <Brand />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex lg:gap-9">
          {navLinks}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeSwitch />
          <div className="accounts hidden items-center gap-2 md:flex">{accountLinks}</div>
          <button
            ref={trigger}
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink md:hidden"
            onClick={() => setIsOpen((value) => !value)}
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isOpen}
            aria-controls="site-menu"
          >
            {isOpen ? (
              <X className="h-5 w-5" aria-hidden />
            ) : (
              <Menu className="h-5 w-5" aria-hidden />
            )}
          </button>
        </div>
      </div>
      <div
        id="site-menu"
        hidden={!isOpen}
        className="absolute inset-x-0 top-full border-y border-line bg-nav px-6 pb-4 pt-2 shadow-lg md:hidden"
      >
        <nav aria-label="Main">{navLinks}</nav>
        <div className="mt-2 flex gap-3">{accountLinks}</div>
      </div>
    </header>
  );
}
