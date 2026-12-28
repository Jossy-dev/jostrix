import { createSecret } from '@jostrix/runtime';
export function slugify(input) {
    return input
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
}
export function toIsoString(value) {
    return value ? value.toISOString() : null;
}
export function createRequestId() {
    return createSecret('req', 10);
}
export function maskSecret(secret, visible = 4) {
    const tail = secret.slice(-visible);
    return `${'•'.repeat(Math.max(secret.length - visible, 8))}${tail}`;
}
//# sourceMappingURL=utils.js.map