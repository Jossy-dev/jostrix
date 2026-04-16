import { createHash, randomBytes } from 'node:crypto';

export function createSecret(prefix: string, bytes = 24) {
  return `${prefix}_${randomBytes(bytes).toString('base64url')}`;
}

export function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex');
}
