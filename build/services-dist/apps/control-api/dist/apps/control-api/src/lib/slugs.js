import { randomBytes } from 'node:crypto';
import { slugify } from './utils.js';
/** Returns the plain slug when it is free, otherwise the slug with a short random suffix. */
export async function uniqueSlug(name, fallback, isTaken) {
    const base = slugify(name) || fallback;
    return (await isTaken(base)) ? `${base}-${randomBytes(3).toString('hex')}` : base;
}
//# sourceMappingURL=slugs.js.map