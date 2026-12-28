import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from '../lib/cn.js';
export function Card({ className, ...props }) {
    return (_jsx("div", { className: cn('panel rounded-xl border border-line bg-surface', className), ...props }));
}
export function CardHeader({ className, ...props }) {
    return _jsx("div", { className: cn('panel-heading space-y-1 p-5 sm:p-6', className), ...props });
}
export function CardTitle({ as: Heading = 'h2', className, ...props }) {
    return _jsx(Heading, { className: cn('text-lg font-semibold text-ink', className), ...props });
}
export function CardDescription({ className, ...props }) {
    return _jsx("p", { className: cn('text-sm text-muted', className), ...props });
}
export function CardContent({ className, ...props }) {
    return _jsx("div", { className: cn('panel-content p-5 pt-0 sm:p-6 sm:pt-0', className), ...props });
}
//# sourceMappingURL=card.js.map