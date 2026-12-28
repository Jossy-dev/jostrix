/**
 * Tells the administrator through ntfy that a contact message arrived. Anyone who knows the topic can
 * read it, so this never includes who wrote or what they said. Failures are logged and never thrown,
 * because the message itself is already saved.
 */
export declare function notifyContactMessage(): Promise<void>;
//# sourceMappingURL=notify.d.ts.map