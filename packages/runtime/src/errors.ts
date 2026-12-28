export type RuntimeErrorCode =
  | 'COMMAND_REJECTED'
  | 'DATABASE_NOT_FOUND'
  | 'NO_CAPACITY'
  | 'RUNTIME_UNAVAILABLE';

const statusCodes: Record<RuntimeErrorCode, number> = {
  COMMAND_REJECTED: 400,
  DATABASE_NOT_FOUND: 404,
  NO_CAPACITY: 503,
  RUNTIME_UNAVAILABLE: 502,
};

/** An error whose message is safe to show to the caller. */
export class RuntimeError extends Error {
  readonly statusCode: number;

  constructor(
    readonly code: RuntimeErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'RuntimeError';
    this.statusCode = statusCodes[code];
  }
}

export function isRuntimeErrorCode(value: unknown): value is RuntimeErrorCode {
  return typeof value === 'string' && value in statusCodes;
}
