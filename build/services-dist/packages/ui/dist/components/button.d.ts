import * as React from 'react';
declare const variantClasses: {
    readonly primary: "action-primary";
    readonly secondary: "action-secondary";
    readonly ghost: "action-ghost";
    readonly danger: "action-danger";
};
declare const sizeClasses: {
    readonly sm: "min-h-10 px-4 py-2 text-sm";
    readonly md: "min-h-11 px-4 py-2 text-sm";
    readonly lg: "min-h-12 px-5 py-3 text-[15px]";
};
interface ButtonStyle {
    variant?: keyof typeof variantClasses | undefined;
    size?: keyof typeof sizeClasses | undefined;
    className?: string | undefined;
}
/** The look of a button, for links that need it. */
export declare function buttonClasses({ variant, size, className }?: ButtonStyle): string;
export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof variantClasses;
    size?: keyof typeof sizeClasses;
};
export declare const Button: React.ForwardRefExoticComponent<React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof variantClasses;
    size?: keyof typeof sizeClasses;
} & React.RefAttributes<HTMLButtonElement>>;
export {};
//# sourceMappingURL=button.d.ts.map