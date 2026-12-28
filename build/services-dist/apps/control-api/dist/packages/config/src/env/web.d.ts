import { z } from 'zod';
declare const WebEnvSchema: z.ZodEffects<z.ZodObject<{
    NODE_ENV: z.ZodDefault<z.ZodEnum<["development", "test", "production"]>>;
    NEXT_PUBLIC_APP_URL: z.ZodString;
    NEXT_PUBLIC_CONTROL_API_BASE_URL: z.ZodOptional<z.ZodString>;
    NEXT_PUBLIC_API_BASE_URL: z.ZodOptional<z.ZodString>;
    NEXT_PUBLIC_DOCS_URL: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    NODE_ENV: "production" | "development" | "test";
    NEXT_PUBLIC_APP_URL: string;
    NEXT_PUBLIC_CONTROL_API_BASE_URL?: string | undefined;
    NEXT_PUBLIC_API_BASE_URL?: string | undefined;
    NEXT_PUBLIC_DOCS_URL?: string | undefined;
}, {
    NEXT_PUBLIC_APP_URL: string;
    NODE_ENV?: "production" | "development" | "test" | undefined;
    NEXT_PUBLIC_CONTROL_API_BASE_URL?: string | undefined;
    NEXT_PUBLIC_API_BASE_URL?: string | undefined;
    NEXT_PUBLIC_DOCS_URL?: string | undefined;
}>, {
    NEXT_PUBLIC_CONTROL_API_BASE_URL: string;
    NODE_ENV: "production" | "development" | "test";
    NEXT_PUBLIC_APP_URL: string;
    NEXT_PUBLIC_API_BASE_URL?: string | undefined;
    NEXT_PUBLIC_DOCS_URL?: string | undefined;
}, {
    NEXT_PUBLIC_APP_URL: string;
    NODE_ENV?: "production" | "development" | "test" | undefined;
    NEXT_PUBLIC_CONTROL_API_BASE_URL?: string | undefined;
    NEXT_PUBLIC_API_BASE_URL?: string | undefined;
    NEXT_PUBLIC_DOCS_URL?: string | undefined;
}>;
export type WebEnv = z.infer<typeof WebEnvSchema>;
export declare function parseWebEnv(input: NodeJS.ProcessEnv): WebEnv;
export {};
//# sourceMappingURL=web.d.ts.map