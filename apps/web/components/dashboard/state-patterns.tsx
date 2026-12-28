'use client';

import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@jostrix/ui';

const toneStyles = {
  info: {
    icon: Info,
    className: 'border-infoLine bg-infoSoft text-info',
  },
  success: {
    icon: CheckCircle2,
    className: 'border-successLine bg-successSoft text-success',
  },
  warning: {
    icon: AlertTriangle,
    className: 'border-warningLine bg-warningSoft text-warning',
  },
  danger: {
    icon: AlertTriangle,
    className: 'border-dangerLine bg-dangerSoft text-danger',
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
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const Icon = toneStyles[tone].icon;

  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col gap-4 notice rounded-xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between',
        toneStyles[tone].className,
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-current/10 bg-surface">
          <Icon className="h-4 w-4" aria-hidden />
        </div>
        <div>
          <div className="text-sm font-semibold text-ink">{title}</div>
          {description ? <div className="mt-1 text-sm leading-6">{description}</div> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function PanelSkeleton({ className, lines = 3 }: { className?: string; lines?: number }) {
  return (
    <Card role="status" className={cn('skeleton overflow-hidden bg-surface', className)}>
      <span className="sr-only">Loading</span>
      <CardHeader className="space-y-3">
        <div className="h-4 w-28 rounded-md bg-selected" />
        <div className="h-8 w-52 rounded-md bg-track" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: lines }).map((_, index) => (
          <div key={index} className="h-12 rounded-xl bg-inset" />
        ))}
      </CardContent>
    </Card>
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
    <Card className={cn('border-dangerLine bg-dangerSoft', className)}>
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
