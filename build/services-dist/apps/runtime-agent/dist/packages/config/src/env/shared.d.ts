import { z } from 'zod';
export declare function isLoopbackOrPrivateHost(hostname: string): boolean;
/**
 * Parses boolean environment variables. `z.coerce.boolean()` must not be used for
 * this: it treats every non-empty string, including "false", as true.
 */
export declare function booleanFlag(defaultValue: boolean): z.ZodEffects<z.ZodOptional<z.ZodEnum<["true", "false", "1", "0", "yes", "no", "on", "off", ""]>>, boolean, "" | "0" | "1" | "on" | "off" | "true" | "false" | "yes" | "no" | undefined>;
/** Parses a comma-separated list of email addresses into normalized form. */
export declare function emailList(): z.ZodPipeline<z.ZodEffects<z.ZodDefault<z.ZodString>, string[], string | undefined>, z.ZodArray<z.ZodString, "many">>;
export declare function looksLikePlaceholder(value: string): boolean;
export declare function resolveLocalDevUrl(value: string | undefined, fallbackUrl: string, nodeEnv: string): string | undefined;
export declare function validateRequiredTokenPair(input: Partial<Record<'RUNTIME_AGENT_TOKEN' | 'INTERNAL_API_TOKEN', string | undefined>>, ctx: z.RefinementCtx, key?: 'RUNTIME_AGENT_TOKEN' | 'INTERNAL_API_TOKEN'): void;
export declare function validateNoPlaceholder(key: string, value: string | undefined, ctx: z.RefinementCtx): void;
export declare function validateProductionPublicUrl(key: string, value: string | undefined, nodeEnv: string, ctx: z.RefinementCtx): void;
export declare function validateProductionServiceUrl(key: string, value: string | undefined, nodeEnv: string, ctx: z.RefinementCtx): void;
export declare function validatePrismaPoolerUrl(key: string, value: string | undefined, ctx: z.RefinementCtx): void;
export declare function validateUpstashRedisUrl(key: string, value: string | undefined, ctx: z.RefinementCtx): void;
//# sourceMappingURL=shared.d.ts.map