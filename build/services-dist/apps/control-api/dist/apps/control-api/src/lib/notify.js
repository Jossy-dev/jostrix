import { env } from '../env.js';
import { logger } from './logger.js';
/**
 * Tells the administrator through ntfy that a contact message arrived. Anyone who knows the topic can
 * read it, so this never includes who wrote or what they said. Failures are logged and never thrown,
 * because the message itself is already saved.
 */
export async function notifyContactMessage() {
    if (!env.NTFY_TOPIC_URL) {
        return;
    }
    try {
        const response = await fetch(env.NTFY_TOPIC_URL, {
            method: 'POST',
            headers: {
                Title: 'New JoStrix contact message',
                Tags: 'envelope',
                Click: new URL('/app/admin', env.WEB_URL).toString(),
            },
            body: 'Open Messages in Service admin to read it.',
            signal: AbortSignal.timeout(5_000),
        });
        if (!response.ok) {
            logger.error({ statusCode: response.status }, 'ntfy refused a notification');
        }
    }
    catch (error) {
        logger.error({ err: error }, 'ntfy could not be reached');
    }
}
//# sourceMappingURL=notify.js.map