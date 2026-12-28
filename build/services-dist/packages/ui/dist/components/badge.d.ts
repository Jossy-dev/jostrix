import * as React from 'react';
declare const toneClasses: {
    readonly neutral: "border-line bg-hover text-copy";
    readonly success: "border-successLine bg-successSoft text-success";
    readonly warning: "border-warningLine bg-warningSoft text-warning";
    readonly danger: "border-dangerLine bg-dangerSoft text-danger";
    readonly info: "border-infoLine bg-infoSoft text-info";
};
export declare function Badge({ className, tone, ...props }: React.HTMLAttributes<HTMLSpanElement> & {
    tone?: keyof typeof toneClasses;
}): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=badge.d.ts.map