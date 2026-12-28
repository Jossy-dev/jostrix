/** Returns the plain slug when it is free, otherwise the slug with a short random suffix. */
export declare function uniqueSlug(name: string, fallback: string, isTaken: (slug: string) => Promise<boolean>): Promise<string>;
//# sourceMappingURL=slugs.d.ts.map