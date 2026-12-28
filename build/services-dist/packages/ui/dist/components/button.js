import { jsx as _jsx } from "react/jsx-runtime";
import * as React from 'react';
import { cn } from '../lib/cn.js';
const variantClasses = {
    primary: 'action-primary',
    secondary: 'action-secondary',
    ghost: 'action-ghost',
    danger: 'action-danger',
};
const sizeClasses = {
    sm: 'min-h-10 px-4 py-2 text-sm',
    md: 'min-h-11 px-4 py-2 text-sm',
    lg: 'min-h-12 px-5 py-3 text-[15px]',
};
/** The look of a button, for links that need it. */
export function buttonClasses({ variant = 'primary', size = 'md', className } = {}) {
    return cn('action inline-flex items-center justify-center gap-2 rounded-lg font-medium disabled:pointer-events-none disabled:opacity-50', variantClasses[variant], sizeClasses[size], className);
}
export const Button = React.forwardRef(function Button({ className, variant, size, type = 'button', ...props }, ref) {
    return (_jsx("button", { ref: ref, type: type, className: buttonClasses({ variant, size, className }), ...props }));
});
//# sourceMappingURL=button.js.map