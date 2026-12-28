const statusCodes = {
    COMMAND_REJECTED: 400,
    DATABASE_NOT_FOUND: 404,
    NO_CAPACITY: 503,
    RUNTIME_UNAVAILABLE: 502,
};
/** An error whose message is safe to show to the caller. */
export class RuntimeError extends Error {
    code;
    statusCode;
    constructor(code, message, options) {
        super(message, options);
        this.code = code;
        this.name = 'RuntimeError';
        this.statusCode = statusCodes[code];
    }
}
export function isRuntimeErrorCode(value) {
    return typeof value === 'string' && value in statusCodes;
}
//# sourceMappingURL=errors.js.map