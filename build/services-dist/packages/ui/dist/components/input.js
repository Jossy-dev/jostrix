import { jsx as _jsx } from "react/jsx-runtime";
import * as React from 'react';
import { cn } from '../lib/cn.js';
export const Input = React.forwardRef(function Input({ className, ...props }, ref) {
    return (_jsx("input", { ref: ref, className: cn('flex h-11 w-full rounded-xl border border-line bg-field px-3 py-2 text-sm text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus', className), ...props }));
});
//# sourceMappingURL=input.js.map