import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
function resolveKey(input) {
    const normalized = input.trim();
    try {
        const buffer = Buffer.from(normalized, 'base64');
        if (buffer.length === 32) {
            return buffer;
        }
    }
    catch {
        // noop
    }
    const utf8 = Buffer.from(normalized, 'utf8');
    if (utf8.length >= 32) {
        return utf8.subarray(0, 32);
    }
    const padded = Buffer.alloc(32);
    utf8.copy(padded);
    return padded;
}
export function encryptSecret(secret, encryptionKey) {
    const iv = randomBytes(12);
    const key = resolveKey(encryptionKey);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]).toString('base64');
}
export function decryptSecret(payload, encryptionKey) {
    const raw = Buffer.from(payload, 'base64');
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const key = resolveKey(encryptionKey);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}
//# sourceMappingURL=crypto.js.map