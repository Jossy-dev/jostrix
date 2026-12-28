import Fastify from 'fastify';
/** Private HTTP API in front of Docker. It must never be reachable from the internet. */
export declare function buildApp(): Promise<Fastify.FastifyInstance<import("http").Server<typeof import("http").IncomingMessage, typeof import("http").ServerResponse>, import("http").IncomingMessage, import("http").ServerResponse<import("http").IncomingMessage>, import("pino").Logger<never, boolean>, Fastify.FastifyTypeProviderDefault>>;
//# sourceMappingURL=app.d.ts.map