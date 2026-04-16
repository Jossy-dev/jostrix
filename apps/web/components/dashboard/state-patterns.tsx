'use client';

import { AlertTriangle, CheckCircle2, Info, LoaderCircle } from 'lucide-react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@jostrix/ui';

const toneStyles = {
  info: {
    icon: Info,
    className: 'border-white/10 bg-white/[0.03] text-slate-200',
  },
  success: {
    icon: CheckCircle2,
    className: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100',
  },
  warning: {
    icon: AlertTriangle,
    className: 'border-amber-400/20 bg-amber-400/10 text-amber-100',
  },
  danger: {
    icon: AlertTriangle,
    className: 'border-rose-400/20 bg-rose-400/10 text-rose-100',
  },
} as const;

export function StatusBanner({
  tone = 'info',
  title,
  description,
  action,
  className,
}: {
  tone?: keyof typeof toneStyles;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const Icon = toneStyles[tone].icon;

  return (
    <div
      className={cn(
        'flex flex-col gap-4 rounded-[28px] border px-5 py-4 sm:flex-row sm:items-center sm:justify-between',
        toneStyles[tone].className,
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-current/10 bg-black/10">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <div className="text-sm font-semibold text-white">{title}</div>
          <p className="mt-1 text-sm leading-6 text-inherit/90">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function PanelSkeleton({
  className,
  lines = 3,
}: {
  className?: string;
  lines?: number;
}) {
  return (
    <Card className={cn('overflow-hidden bg-[#0c141d]', className)}>
      <CardHeader className="space-y-3">
        <div className="h-4 w-28 rounded-full bg-white/10" />
        <div className="h-8 w-52 rounded-full bg-white/8" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: lines }).map((_, index) => (
          <div key={index} className="h-12 rounded-2xl bg-white/[0.04]" />
        ))}
      </CardContent>
    </Card>
  );
}

export function AppShellLoadingState() {
  return (
    <div className="min-h-screen bg-[#081019]">
      <div className="pointer-events-none absolute inset-0 site-grid opacity-20" />
      <div className="mx-auto flex max-w-[1600px] gap-6 px-4 py-4 lg:px-6">
        <aside className="hidden w-[296px] shrink-0 lg:flex">
          <div className="w-full rounded-[32px] border border-white/10 bg-[#0c141d] p-5">
            <div className="h-11 w-40 rounded-2xl bg-white/8" />
            <div className="mt-6 h-24 rounded-[28px] bg-white/[0.04]" />
            <div className="mt-6 grid gap-3">
              {Array.from({ length: 7 }).map((_, index) => (
                <div key={index} className="h-12 rounded-2xl bg-white/[0.04]" />
              ))}
            </div>
          </div>
        </aside>
        <div className="min-w-0 flex-1 space-y-5">
          <div className="rounded-[32px] border border-white/10 bg-[#0c141d] p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-3">
                <div className="h-4 w-24 rounded-full bg-white/10" />
                <div className="h-8 w-64 rounded-full bg-white/8" />
                <div className="h-4 w-96 max-w-full rounded-full bg-white/[0.06]" />
              </div>
              <div className="hidden h-11 w-32 rounded-2xl bg-white/[0.06] sm:block" />
            </div>
          </div>
          <div className="grid gap-4 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-36 rounded-[28px] border border-white/10 bg-[#0c141d]" />
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.12fr_0.88fr]">
            <PanelSkeleton lines={4} />
            <PanelSkeleton lines={4} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function QueryErrorCard({
  title,
  description,
  actionLabel = 'Try again',
  onRetry,
  className,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Card className={cn('border-rose-400/20 bg-rose-400/5', className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {onRetry ? (
        <CardContent>
          <Button variant="secondary" onClick={onRetry}>
            {actionLabel}
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}

export function LoadingBadge({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs uppercase tracking-[0.18em] text-slate-300">
      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
      {label}
    </div>
  );
}
