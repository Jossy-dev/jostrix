import { z } from 'zod';
export declare const adminPageSize = 100;
export declare const idSchema: z.ZodObject<{
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
}, {
    id: string;
}>;
export declare const listSchema: z.ZodObject<{
    search: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    search: string;
}, {
    search?: string | undefined;
}>;
/** Keeps admin routes out of the public API documentation. */
export declare function adminSchema(summary: string): {
    schema: {
        tags: string[];
        summary: string;
        hide: boolean;
    };
};
//# sourceMappingURL=shared.d.ts.map