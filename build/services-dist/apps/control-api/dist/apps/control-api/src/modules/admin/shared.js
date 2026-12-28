import { z } from 'zod';
export const adminPageSize = 100;
export const idSchema = z.object({ id: z.string().min(1) });
export const listSchema = z.object({ search: z.string().trim().max(100).default('') });
/** Keeps admin routes out of the public API documentation. */
export function adminSchema(summary) {
    return { schema: { tags: ['admin'], summary, hide: true } };
}
//# sourceMappingURL=shared.js.map