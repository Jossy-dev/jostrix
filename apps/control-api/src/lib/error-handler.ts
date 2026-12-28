import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { RuntimeError } from '@jostrix/runtime';
import { ZodError } from 'zod';

function isUniqueViolation(error: Error) {
  return 'code' in error && error.code === 'P2002';
}

function describe(error: FastifyError): { statusCode: number; message: string } {
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    const field = issue?.path.join('.');
    const message = issue?.message ?? 'The request is not valid.';
    return { statusCode: 400, message: field ? `${field}: ${message}` : message };
  }

  if (error instanceof RuntimeError) {
    return { statusCode: error.statusCode, message: error.message };
  }

  if (isUniqueViolation(error)) {
    return { statusCode: 409, message: 'That already exists. Please try again with a different name.' };
  }

  return { statusCode: error.statusCode ?? 500, message: error.message };
}

/** Turns every error into the same JSON shape without leaking internal details. */
export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  const { statusCode, message } = describe(error);
  const isExpected = statusCode < 500 || error instanceof RuntimeError || error.expose === true;

  if (statusCode >= 500) {
    request.log.error({ err: error }, 'Request failed');
  } else {
    request.log.info({ err: { name: error.name, message } }, 'Request rejected');
  }

  return reply.status(statusCode).send({
    error: error.name,
    message: isExpected ? message : 'Something went wrong on our side. Please try again.',
    requestId: request.id,
  });
}

declare module 'fastify' {
  interface FastifyError {
    /** Set by http-errors when the message is safe to show to clients. */
    expose?: boolean;
  }
}
