import * as React from 'react';
import { cn } from '../lib/cn.js';

const toneClasses = {
  neutral: 'border-line bg-hover text-copy',
  success: 'border-successLine bg-successSoft text-success',
  warning: 'border-warningLine bg-warningSoft text-warning',
  danger: 'border-dangerLine bg-dangerSoft text-danger',
  info: 'border-infoLine bg-infoSoft text-info',
} as const;

export function Badge({
  className,
  tone = 'neutral',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof toneClasses }) {
  return (
    <span
      className={cn(
        'inline-flex items-center status-tag rounded-md border px-2.5 py-1 text-xs font-medium',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
