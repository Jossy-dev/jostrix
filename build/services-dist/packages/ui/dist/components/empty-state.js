import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from '../lib/cn.js';
export function EmptyState({ title, description, action, className }) {
    return (_jsxs("div", { className: cn('flex flex-col items-start gap-4 empty rounded-xl border border-dashed border-control bg-surface p-6 sm:p-10', className), children: [_jsxs("div", { className: "space-y-2", children: [_jsx("h2", { className: "text-lg font-semibold text-ink", children: title }), description ? (_jsx("p", { className: "max-w-xl text-sm leading-6 text-muted", children: description })) : null] }), action] }));
}
//# sourceMappingURL=empty-state.js.map