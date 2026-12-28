import { z } from 'zod';
import { env } from '../env.js';
import { logger } from './logger.js';
const verifyUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const resultSchema = z.object({
    success: z.boolean(),
    hostname: z.string().optional(),
    action: z.string().optional(),
    'error-codes': z.array(z.string()).default([]),
});
/** Asks Cloudflare whether a token came from a real visitor. Each token works once, for five minutes. */
export async function verifyTurnstile(token, action, remoteIp) {
    if (!env.TURNSTILE) {
        return 'unavailable';
    }
    try {
        const response = await fetch(verifyUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ secret: env.TURNSTILE.secretKey, response: token, remoteip: remoteIp }),
            signal: AbortSignal.timeout(5_000),
        });
        const result = resultSchema.parse(await response.json());
        if (!result.success) {
            const codes = result['error-codes'];
            // These mean our own setup or Cloudflare is at fault, not the visitor.
            if (codes.some((code) => code.endsWith('-input-secret') || code === 'internal-error')) {
                logger.error({ codes }, 'Turnstile could not check a visitor');
                return 'unavailable';
            }
            return 'rejected';
        }
        // Test keys always report example.com and no action, so this only applies to real keys.
        const isForThisForm = result.hostname === new URL(env.WEB_URL).hostname && result.action === action;
        return env.NODE_ENV === 'production' && !isForThisForm ? 'rejected' : 'passed';
    }
    catch (error) {
        logger.error({ err: error }, 'Turnstile could not be reached');
        return 'unavailable';
    }
}
//# sourceMappingURL=turnstile.js.map