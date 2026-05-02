'use client';

import { useState } from 'react';
import { Copy, Eye, EyeOff } from 'lucide-react';
import { Button, cn } from '@jostrix/ui';

function maskValue(value: string) {
  if (value.length <= 8) {
    return '••••••••';
  }

  return `${'•'.repeat(Math.max(value.length - 4, 8))}${value.slice(-4)}`;
}

export function SecureValueField({
  label,
  value,
  preview,
  emptyValue,
  detail,
  tone = 'default',
  className,
  onCopy,
  actionLabel,
  onAction,
  actionDisabled = false,
}: {
  label: string;
  value?: string | null | undefined;
  preview?: string | null | undefined;
  emptyValue: string;
  detail?: string;
  tone?: 'default' | 'success';
  className?: string;
  onCopy?: (value: string, label: string) => void | Promise<void>;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
  actionDisabled?: boolean;
}) {
  const [revealed, setRevealed] = useState(false);
  const resolvedValue = value?.trim() ? value : null;
  const normalizedPreview = preview?.trim();
  const resolvedPreview = normalizedPreview && normalizedPreview.length > 0 ? normalizedPreview : null;
  const displayValue = resolvedValue
    ? revealed
      ? resolvedValue
      : resolvedPreview ?? maskValue(resolvedValue)
    : resolvedPreview ?? emptyValue;

  return (
    <div
      className={cn(
        'rounded-[28px] border p-4',
        tone === 'success'
          ? 'border-emerald-400/20 bg-emerald-400/10'
          : 'border-white/10 bg-[#101925]',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div
            className={cn(
              'text-xs uppercase tracking-[0.18em]',
              tone === 'success' ? 'text-emerald-100/80' : 'text-slate-500',
            )}
          >
            {label}
          </div>
          <div
            className={cn(
              'mt-3 break-all font-mono text-sm leading-6',
              tone === 'success' ? 'text-white' : 'text-slate-100',
            )}
          >
            {displayValue}
          </div>
          {detail ? (
            <div className={cn('mt-2 text-sm leading-6', tone === 'success' ? 'text-emerald-100/80' : 'text-slate-400')}>
              {detail}
            </div>
          ) : null}
        </div>

        {resolvedValue || onAction ? (
          <div className="flex shrink-0 gap-2">
            {resolvedValue ? (
              <>
                <Button variant="secondary" size="sm" className="gap-2" onClick={() => setRevealed((current) => !current)}>
                  {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {revealed ? 'Hide' : 'View'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="gap-2"
                  onClick={() => {
                    void onCopy?.(resolvedValue, label);
                  }}
                >
                  <Copy className="h-4 w-4" />
                  Copy
                </Button>
              </>
            ) : null}
            {onAction && actionLabel ? (
              <Button
                variant="secondary"
                size="sm"
                className="gap-2"
                disabled={actionDisabled}
                onClick={() => {
                  void onAction();
                }}
              >
                {actionLabel}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
