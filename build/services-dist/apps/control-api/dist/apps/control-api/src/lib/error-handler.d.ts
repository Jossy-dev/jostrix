import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
/** Turns every error into the same JSON shape without leaking internal details. */
export declare function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply): FastifyReply<import("fastify").RouteGenericInterface, import("fastify").RawServerDefault, import("http").IncomingMessage, import("http").ServerResponse<import("http").IncomingMessage>, unknown, import("fastify").FastifySchema, import("fastify").FastifyTypeProviderDefault, unknown>;
declare module 'fastify' {
    interface FastifyError {
        /** Set by http-errors when the message is safe to show to clients. */
        expose?: boolean;
    }
}
//# sourceMappingURL=error-handler.d.ts.map