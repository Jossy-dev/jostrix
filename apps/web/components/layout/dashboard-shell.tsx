'use client';

import type { ComponentType, ReactNode } from 'react';
import type { MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ChevronRight,
  CreditCard,
  Database,
  FileCode2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ScrollText,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { Badge, Button, cn } from '@jostrix/ui';
import { MotionSection } from '@/components/dashboard/motion';
import { apiRequest } from '@/lib/api';
import { scrollToDashboardAnchor } from '@/lib/dashboard-anchor';
import { getDashboardRouteMeta, isDashboardNavActive } from '@/lib/dashboard-nav';
import { appMotionEase, useMotionPreference } from '@/lib/motion';
import { useMe } from '@/lib/queries';
import { toast } from 'sonner';

const primaryNav = [
  { href: '/app', label: 'Overview', icon: LayoutDashboard },
  { href: '/app/projects', label: 'Projects', icon: FileCode2 },
  { href: '/app/usage', label: 'Usage', icon: Activity },
];

const operationsNav = [
  { href: '/app/databases', label: 'Databases', icon: Database },
  { href: '/app/billing', label: 'Billing', icon: CreditCard },
  { href: '/app/api-keys', label: 'API keys', icon: KeyRound },
  { href: '/app/team', label: 'Team', icon: Users },
  { href: '/app/settings', label: 'Settings', icon: Settings },
  { href: '/app/audit-logs', label: 'Audit logs', icon: ScrollText },
];

const mobileNav = [
  { href: '/app', label: 'Overview', icon: LayoutDashboard },
  { href: '/app/projects', label: 'Projects', icon: FileCode2 },
  { href: '/app/usage', label: 'Usage', icon: Activity },
  { href: '/app/billing', label: 'Billing', icon: CreditCard },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const reducedMotion = useMotionPreference();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data, isLoading } = useMe();
  const pageMeta = getDashboardRouteMeta(pathname);

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
      });
      queryClient.clear();
      router.replace('/login');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to log out');
    }
  }

  function handleCreateProjectLinkClick(event: MouseEvent<HTMLAnchorElement>) {
    if (pathname !== '/app/projects') {
      return;
    }

    event.preventDefault();
    scrollToDashboardAnchor('create-project', reducedMotion ? 'auto' : 'smooth');
  }

  const organizationName = data?.user.organizationName ?? 'JoStrix workspace';
  const userHandle = data?.user.email ? `@${data.user.email.split('@')[0]}` : null;
  const signedInName = data?.user.name ?? userHandle ?? 'Workspace member';
  const signedInRole = data?.user.role ?? 'member';
  const overlayExitMotion = reducedMotion ? {} : { exit: { opacity: 0 } };
  const panelExitMotion = reducedMotion ? {} : { exit: { opacity: 0, y: 18 } };

  return (
    <div className="relative h-[100dvh] overflow-hidden bg-[#081019] text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.02)_0%,transparent_18%,transparent_100%)]" />
      <div className="pointer-events-none absolute inset-0 site-grid opacity-15" />

      <div className="mx-auto flex h-full max-w-[1600px] gap-4 px-3 py-3 sm:px-4 sm:py-4 lg:px-5 xl:gap-6 xl:px-6">
        <aside className="hidden h-full min-h-0 w-[272px] shrink-0 lg:flex xl:w-[296px]">
          <MotionSection className="flex h-full min-h-0 w-full flex-col rounded-[32px] border border-white/10 bg-[#0c141d] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.24)]">
            <Link href="/" className="flex items-center gap-4 rounded-[24px] border border-white/10 bg-[#101925] px-4 py-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                <div className="h-2.5 w-2.5 rounded-full bg-white" />
              </div>
              <div>
                <div className="text-base font-semibold text-white">JoStrix</div>
                <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Control Plane</div>
              </div>
            </Link>

            <div className="mt-5 rounded-[28px] border border-white/10 bg-[#101925] p-4">
              {isLoading ? (
                <div className="space-y-3">
                  <div className="h-4 w-32 rounded-full bg-white/10" />
                  <div className="h-3 w-40 rounded-full bg-white/[0.06]" />
                </div>
              ) : (
                <>
                  <div className="text-sm font-medium text-white">{organizationName}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge tone="neutral" className="bg-white/[0.04] text-slate-300">
                      {signedInRole}
                    </Badge>
                    <span className="text-xs text-slate-500">{data?.user.email}</span>
                  </div>
                </>
              )}
            </div>

            <div className="app-scroll-region mt-6 min-h-0 flex-1 overflow-y-auto pr-1">
              <NavGroup title="Primary" items={primaryNav} pathname={pathname} />
              <NavGroup title="Operations" items={operationsNav} pathname={pathname} className="mt-6" />

              <div className="mt-6 space-y-4 pb-1">
                <div className="rounded-[28px] border border-white/10 bg-[#101925] p-4">
                  <div className="text-xs uppercase tracking-[0.22em] text-slate-500">Start here</div>
                  <div className="mt-3 text-sm leading-6 text-slate-300">
                    Create a Redis project, let JoStrix issue the first database and key, then open the project
                    page to connect.
                  </div>
                  <Link
                    href="/app/projects#create-project"
                    className="mt-4 inline-flex"
                    onClick={handleCreateProjectLinkClick}
                  >
                    <Button className="gap-2" size="sm">
                      <Plus className="h-4 w-4" />
                      New project
                    </Button>
                  </Link>
                </div>

                <Button variant="secondary" className="w-full justify-center gap-2" onClick={() => void handleLogout()}>
                  <LogOut className="h-4 w-4" />
                  Log out
                </Button>
              </div>
            </div>
          </MotionSection>
        </aside>

        <div className="min-h-0 min-w-0 flex-1">
          <div className="app-scroll-region flex h-full min-h-0 flex-col overflow-y-auto overscroll-contain">
            <header className="z-40 space-y-4 pb-4 lg:sticky lg:top-0 lg:pb-5">
              <div className="rounded-[28px] border border-white/10 bg-[#0c141d]/95 px-4 py-4 shadow-[0_20px_50px_rgba(0,0,0,0.22)] backdrop-blur-md lg:px-6">
              <div className="flex items-center justify-between gap-3 lg:hidden">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-[#101925] text-white transition hover:bg-white/[0.06]"
                    aria-label="Open navigation menu"
                  >
                    <Menu className="h-5 w-5" />
                  </button>
                  <div>
                    <div className="text-sm font-semibold text-white">JoStrix</div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{pageMeta.eyebrow}</div>
                  </div>
                </div>
                <Link href="/app/projects#create-project" onClick={handleCreateProjectLinkClick}>
                  <Button size="sm" className="gap-2">
                    <Plus className="h-4 w-4" />
                    New
                  </Button>
                </Link>
              </div>

              <div className="mt-4 flex flex-col gap-4 lg:mt-0 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="hidden items-center gap-2 text-xs uppercase tracking-[0.22em] text-slate-500 lg:flex">
                    <span>{pageMeta.eyebrow}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                    <span>{organizationName}</span>
                  </div>
                  <div className="mt-1 text-[1.95rem] font-semibold tracking-tight text-white sm:text-[2.2rem]">
                    {pageMeta.title}
                  </div>
                  <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400 sm:text-[15px]">
                    {pageMeta.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/app/projects#create-project"
                    className="hidden lg:inline-flex"
                    onClick={handleCreateProjectLinkClick}
                  >
                    <Button className="gap-2">
                      <Plus className="h-4 w-4" />
                      New project
                    </Button>
                  </Link>
                  <div className="hidden rounded-[24px] border border-white/10 bg-[#101925] px-4 py-3 text-left lg:block">
                    <div className="text-sm font-medium text-white">{userHandle ?? signedInName}</div>
                    <div className="text-xs text-slate-500">{data?.user.name ?? signedInRole}</div>
                  </div>
                  <Button variant="secondary" className="hidden gap-2 lg:inline-flex" onClick={() => void handleLogout()}>
                    <LogOut className="h-4 w-4" />
                    Log out
                  </Button>
                </div>
              </div>
              </div>
            </header>

            <main className="flex-1 pb-28 lg:pb-10">
              {children}
            </main>
          </div>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-4 z-40 px-4 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between rounded-[26px] border border-white/10 bg-[#0c141d]/96 px-3 py-2 shadow-[0_20px_40px_rgba(0,0,0,0.22)] backdrop-blur-md">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const active = isDashboardNavActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-medium transition',
                  active ? 'bg-white/[0.08] text-white' : 'text-slate-500',
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={cn(
              'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-medium transition',
              pathname.startsWith('/app/databases') ||
                pathname.startsWith('/app/team') ||
                pathname.startsWith('/app/settings') ||
                pathname.startsWith('/app/api-keys') ||
                pathname.startsWith('/app/audit-logs')
                ? 'bg-white/[0.08] text-white'
                : 'text-slate-500',
            )}
            aria-label="Open more navigation items"
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.24, ease: appMotionEase }}
            className="fixed inset-0 z-50 overflow-hidden bg-black/60 px-4 py-4 backdrop-blur-sm lg:hidden"
            {...overlayExitMotion}
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.28, ease: appMotionEase }}
              className="mx-auto flex h-full max-w-xl flex-col overflow-hidden rounded-[32px] border border-white/10 bg-[#0c141d] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.28)]"
              {...panelExitMotion}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-white">Navigation</div>
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{organizationName}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-[#101925] text-white"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="app-scroll-region mt-8 min-h-0 flex-1 overflow-y-auto pr-1">
                <NavGroup
                  title="Primary"
                  items={primaryNav}
                  pathname={pathname}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
                <NavGroup
                  title="Operations"
                  items={operationsNav}
                  pathname={pathname}
                  onNavigate={() => setMobileMenuOpen(false)}
                  className="mt-8"
                />

                <div className="mt-8 space-y-3 pb-1">
                  <Link
                    href="/app/projects#create-project"
                    onClick={(event) => {
                      setMobileMenuOpen(false);
                      handleCreateProjectLinkClick(event);
                    }}
                  >
                    <Button className="w-full gap-2">
                      <Plus className="h-4 w-4" />
                      Create project
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    className="w-full gap-2"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void handleLogout();
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function NavGroup({
  title,
  items,
  pathname,
  className,
  onNavigate,
}: {
  title: string;
  items: { href: string; label: string; icon: ComponentType<{ className?: string }> }[];
  pathname: string;
  className?: string;
  onNavigate?: () => void;
}) {
  return (
    <div className={cn('mt-6', className)}>
      <div className="mb-3 px-2 text-xs uppercase tracking-[0.2em] text-slate-500">{title}</div>
      <div className="grid gap-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isDashboardNavActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'group flex items-center justify-between rounded-[24px] border px-3 py-3.5 text-sm transition',
                active
                  ? 'border-white/16 bg-white/[0.07] text-white'
                  : 'border-transparent bg-transparent text-slate-400 hover:border-white/10 hover:bg-white/[0.03] hover:text-white',
              )}
              {...(onNavigate ? { onClick: onNavigate } : {})}
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-2xl border transition',
                    active
                      ? 'border-white/12 bg-black/20 text-white'
                      : 'border-white/8 bg-white/[0.02] text-slate-400 group-hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span>{item.label}</span>
              </div>
              <ChevronRight
                className={cn('h-4 w-4 transition', active ? 'text-white' : 'text-slate-600 group-hover:text-slate-400')}
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
