import type { FastifyPluginAsync } from 'fastify';
import { env } from '../../env.js';
import { applySubscription, stripe } from './stripe.js';

const subscriptionEvents = [
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
];

/** Stripe calls this after a payment. The signature covers the exact bytes, so the body is not parsed. */
export const billingWebhookRoutes: FastifyPluginAsync = async (app) => {
  app.addContentTypeParser('application/json', { parseAs: 'buffer' }, (_request, body, done) => {
    done(null, body);
  });

  app.post(
    '/billing/webhook',
    { schema: { tags: ['billing'], summary: 'Receive subscription changes from Stripe' } },
    async (request) => {
      if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
        throw app.httpErrors.notFound('Route not found.');
      }

      const event = verifyEvent(request.body, request.headers['stripe-signature']);
      if (!event) {
        throw app.httpErrors.badRequest('Invalid signature.');
      }

      if (subscriptionEvents.includes(event.type)) {
        // Events can arrive late or out of order, so the current state is fetched instead of trusted.
        const { id } = event.data.object as { id: string };
        await applySubscription(await stripe.subscriptions.retrieve(id));
      }
      return { received: true };
    },
  );
};

function verifyEvent(body: unknown, signature: string | string[] | undefined) {
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET || !Buffer.isBuffer(body) || typeof signature !== 'string') {
    return null;
  }
  try {
    return stripe.webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return null;
  }
}
