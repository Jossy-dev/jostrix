import { createHmac } from 'node:crypto';
import { sha256 } from './secrets.js';
export const agentUsername = 'jostrix-agent';
export const plaintextPort = 6379;
export const tlsPort = 6380;
/**
 * Commands customers may run. Everything that could reach the host, other servers,
 * or JoStrix's own configuration is removed, then the everyday commands that Redis
 * also classes as "dangerous" are added back.
 */
const customerRules = [
    '~*',
    '&*',
    '+@all',
    '-@admin',
    '-@dangerous',
    '+client|list',
    '+flushall',
    '+flushdb',
    '+info',
    '+keys',
    '+restore',
    '+role',
    '+sort',
    '+sort_ro',
    '+swapdb',
].join(' ');
/** Derives the agent's per-database password so that it never needs to be stored. */
export function deriveAgentPassword(adminSecret, databaseId) {
    return createHmac('sha256', adminSecret).update(`runtime-agent:${databaseId}`).digest('hex');
}
/** Builds the ACL file. Only password hashes are written, never the passwords. */
export function buildAclFile(customerPassword, agentPassword) {
    return [
        `user default on #${sha256(customerPassword)} ${customerRules}`,
        `user ${agentUsername} on #${sha256(agentPassword)} ~* &* +@all`,
    ].join('\n');
}
export function buildServerConfig({ memoryMb, tlsEnabled }) {
    return [
        'bind * -::*',
        `port ${plaintextPort}`,
        'dir /data',
        'aclfile /data/users.acl',
        'appendonly yes',
        'appendfsync everysec',
        'auto-aof-rewrite-min-size 16mb',
        'save ""',
        `maxmemory ${memoryMb}mb`,
        'maxmemory-policy noeviction',
        'maxclients 256',
        'timeout 0',
        'tcp-keepalive 60',
        'latency-tracking yes',
        'latency-tracking-info-percentiles 95 99',
        ...(tlsEnabled
            ? [
                `tls-port ${tlsPort}`,
                'tls-cert-file /tls/tls.crt',
                'tls-key-file /tls/tls.key',
                'tls-auth-clients no',
                'tls-protocols "TLSv1.2 TLSv1.3"',
            ]
            : []),
    ].join('\n');
}
/**
 * Writes the initial configuration once. Later changes (password rotation, resizing)
 * are saved by the server into the same volume and therefore survive restarts.
 */
export const startScript = [
    'umask 077',
    '[ -f /data/users.acl ] || printf "%s\\n" "$JOSTRIX_ACL" > /data/users.acl',
    '[ -f /data/valkey.conf ] || printf "%s\\n" "$JOSTRIX_CONFIG" > /data/valkey.conf',
    'exec valkey-server /data/valkey.conf',
].join('; ');
/** Leaves headroom above the dataset limit for buffers and append-only-file rewrites. */
export function containerMemoryMb(memoryMb) {
    return Math.ceil(memoryMb * 1.5) + 32;
}
//# sourceMappingURL=runtime-config.js.map