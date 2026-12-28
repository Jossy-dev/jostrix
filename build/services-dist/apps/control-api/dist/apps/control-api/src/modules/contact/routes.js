import { z } from 'zod';
import { prisma } from '@jostrix/db';
import { env } from '../../env.js';
import { notifyContactMessage } from '../../lib/notify.js';
import { verifyTurnstile } from '../../lib/turnstile.js';
const contactSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    company: z.string().trim().max(100).default(''),
    message: z.string().trim().min(10).max(4_000),
    turnstileToken: z.string().min(1, 'Complete the security check first.').max(2_048),
});
export const contactRoutes = async (app) => {
    app.get('/contact', { schema: { tags: ['contact'], summary: 'Settings for the contact form' } }, () => ({
        turnstileSiteKey: env.TURNSTILE?.siteKey ?? null,
    }));
    app.post('/contact', {
        schema: { tags: ['contact'], summary: 'Send a message to the JoStrix team' },
        bodyLimit: 32 * 1024,
        config: { rateLimit: { max: 5, timeWindow: '10 minutes' } },
    }, async (request, reply) => {
        const { turnstileToken, company, ...input } = contactSchema.parse(request.body);
        const outcome = await verifyTurnstile(turnstileToken, 'contact', request.ip);
        if (outcome === 'unavailable') {
            throw app.httpErrors.createError(503, 'Messages cannot be sent right now. Please try again later.', {
                expose: true,
            });
        }
        if (outcome === 'rejected') {
            throw app.httpErrors.forbidden('The security check failed. Please try again.');
        }
        await prisma.contactMessage.create({ data: { ...input, company: company || null } });
        // Not awaited, so a slow notification never holds up the visitor.
        void notifyContactMessage();
        return reply.code(201).send({ received: true });
    });
};
//# sourceMappingURL=routes.js.map