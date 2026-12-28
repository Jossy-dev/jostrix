'use client';

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BookOpen,
  CreditCard,
  Database,
  FileCode2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Button, cn } from '@jostrix/ui';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api';
import { isDashboardNavActive } from '@/lib/dashboard-nav';
import { forgetCredentials } from '@/lib/new-credentials';
import { useMe } from '@/lib/queries';

import { Brand } from './brand';
import { ThemeSwitch } from './theme';

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const mainNav: NavItem[] = [
  { href: '/app', label: 'Overview', icon: LayoutDashboard },
  { href: '/app/projects', label: 'Projects', icon: FileCode2 },
  { href: '/app/databases', label: 'Databases', icon: Database },
  { href: '/app/usage', label: 'Usage', icon: Activity },
];

const accountNav: NavItem[] = [
  { href: '/app/api-keys', label: 'API keys', icon: KeyRound },
  { href: '/app/billing', label: 'Billing', icon: CreditCard },
  { href: '/app/audit-logs', label: 'Audit log', icon: ScrollText },
  { href: '/app/settings', label: 'Settings', icon: Settings },
  { href: '/docs', label: 'Docs', icon: BookOpen },
];

const adminNav: NavItem = { href: '/app/admin', label: 'Service admin', icon: ShieldCheck };

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    menuRef.current?.close();
  }, [pathname]);

  return (
    <div className="workspace min-h-[100dvh] bg-canvas text-ink">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-sm text-canvas focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="sticky top-0 hidden h-[100dvh] w-64 shrink-0 border-r border-line lg:block">
          <Sidebar pathname={pathname} />
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-nav px-4 py-2 lg:hidden">
            <Link href="/app" className="flex h-11 items-center font-semibold text-ink">
              <Brand />
            </Link>
            <button
              type="button"
              onClick={() => menuRef.current?.showModal()}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink hover:bg-hover"
              aria-label="Open menu"
              aria-haspopup="dialog"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
          </header>
          <main
            id="content"
            tabIndex={-1}
            className="px-4 pb-28 pt-6 focus:outline-none sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"
          >
            {children}
          </main>
        </div>
      </div>

      <nav
        aria-label="Main sections"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {mainNav.map(({ href, label, icon: Icon }) => {
          const isActive = isDashboardNavActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium',
                isActive ? 'text-ink' : 'text-muted',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <dialog
        ref={menuRef}
        aria-label="Menu"
        onClick={(event) => {
          // A click on the page behind the menu, or on a link inside it, closes it.
          if (event.target === event.currentTarget || (event.target as Element).closest('a')) {
            event.currentTarget.close();
          }
        }}
        className="m-0 ml-auto h-[100dvh] max-h-none w-72 max-w-[85vw] border-l border-line bg-surface p-0 text-ink backdrop:bg-overlay lg:hidden"
      >
        <Sidebar
          pathname={pathname}
          action={
            <button
              type="button"
              onClick={() => menuRef.current?.close()}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink hover:bg-hover"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          }
        />
      </dialog>
    </div>
  );
}

function Sidebar({ pathname, action }: { pathname: string; action?: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useMe().data?.user;
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
      forgetCredentials();
      queryClient.clear();
      router.replace('/login');
      router.refresh();
    } catch (error) {
      setIsLoggingOut(false);
      toast.error(
        error instanceof Error ? error.message : 'You could not be logged out. Try again.',
      );
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <Link href="/app" className="font-semibold text-ink">
            <Brand />
          </Link>
          <div className="mt-4 h-5 truncate text-sm text-muted">{user?.organizationName}</div>
        </div>
        <ThemeSwitch />
        {action}
      </div>

      <nav
        aria-label="Dashboard"
        className="app-scroll-region min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-2"
      >
        <NavList items={mainNav} pathname={pathname} />
        <NavList
          items={user?.isAdmin ? [...accountNav, adminNav] : accountNav}
          pathname={pathname}
        />
      </nav>

      <div className="border-t border-line p-3">
        <div className="px-3 pb-2">
          <div className="h-5 truncate text-sm font-medium text-ink">{user?.name}</div>
          <div className="h-5 truncate text-xs text-muted">{user?.email}</div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 px-3"
          disabled={isLoggingOut}
          onClick={() => void handleLogout()}
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Log out
        </Button>
      </div>
    </div>
  );
}

function NavList({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <ul className="space-y-1 border-b border-line pb-4 last:border-0">
      {items.map(({ href, label, icon: Icon }) => {
        const isActive = isDashboardNavActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex h-11 items-center gap-3 rounded-xl px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                isActive ? 'bg-selected text-ink' : 'text-copy hover:bg-hover hover:text-ink',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
