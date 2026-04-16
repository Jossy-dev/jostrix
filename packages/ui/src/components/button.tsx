import * as React from 'react';
import { cn } from '../lib/cn.js';

const variantClasses = {
  primary: 'bg-white text-slate-950 hover:bg-slate-100',
  secondary: 'border border-white/12 bg-white/[0.03] text-white hover:bg-white/[0.07]',
  ghost: 'text-slate-200 hover:bg-white/5',
  danger: 'bg-rose-500 text-white hover:bg-rose-400',
} as const;

const sizeClasses = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
} as const;

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variantClasses;
  size?: keyof typeof sizeClasses;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:pointer-events-none disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
});
