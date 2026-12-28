export type TurnstileOutcome = 'passed' | 'rejected' | 'unavailable';
/** Asks Cloudflare whether a token came from a real visitor. Each token works once, for five minutes. */
export declare function verifyTurnstile(token: string, action: string, remoteIp: string): Promise<TurnstileOutcome>;
//# sourceMappingURL=turnstile.d.ts.map