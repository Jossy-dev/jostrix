export type RuntimeErrorCode = 'COMMAND_REJECTED' | 'DATABASE_NOT_FOUND' | 'NO_CAPACITY' | 'RUNTIME_UNAVAILABLE';
/** An error whose message is safe to show to the caller. */
export declare class RuntimeError extends Error {
    readonly code: RuntimeErrorCode;
    readonly statusCode: number;
    constructor(code: RuntimeErrorCode, message: string, options?: ErrorOptions);
}
export declare function isRuntimeErrorCode(value: unknown): value is RuntimeErrorCode;
//# sourceMappingURL=errors.d.ts.map