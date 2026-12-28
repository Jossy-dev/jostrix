export declare const agentUsername = "jostrix-agent";
export declare const plaintextPort = 6379;
export declare const tlsPort = 6380;
/** Derives the agent's per-database password so that it never needs to be stored. */
export declare function deriveAgentPassword(adminSecret: string, databaseId: string): string;
/** Builds the ACL file. Only password hashes are written, never the passwords. */
export declare function buildAclFile(customerPassword: string, agentPassword: string): string;
export declare function buildServerConfig({ memoryMb, tlsEnabled }: {
    memoryMb: number;
    tlsEnabled: boolean;
}): string;
/**
 * Writes the initial configuration once. Later changes (password rotation, resizing)
 * are saved by the server into the same volume and therefore survive restarts.
 */
export declare const startScript: string;
/** Leaves headroom above the dataset limit for buffers and append-only-file rewrites. */
export declare function containerMemoryMb(memoryMb: number): number;
//# sourceMappingURL=runtime-config.d.ts.map