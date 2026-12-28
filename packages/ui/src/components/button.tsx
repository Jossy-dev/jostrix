import * as React from 'react';
import { cn } from '../lib/cn.js';

const variantClasses = {
  primary: 'action-primary',
  secondary: 'action-secondary',
  ghost: 'action-ghost',
  danger: 'action-danger',
} as const;

const sizeClasses = {
  sm: 'min-h-10 px-4 py-2 text-sm',
  md: 'min-h-11 px-4 py-2 text-sm',
  lg: 'min-h-12 px-5 py-3 text-[15px]',
} as const;

interface ButtonStyle {
  variant?: keyof typeof variantClasses | undefined;
  size?: keyof typeof sizeClasses | undefined;
  className?: string | undefined;
}

/** The look of a button, for links that need it. */
export function buttonClasses({ variant = 'primary', size = 'md', className }: ButtonStyle = {}) {
  return cn(
    'action inline-flex items-center justify-center gap-2 rounded-lg font-medium disabled:pointer-events-none disabled:opacity-50',
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variantClasses;
  size?: keyof typeof sizeClasses;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  );
});
