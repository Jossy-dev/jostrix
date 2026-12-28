const commandPolicies = {
    get: { minArgs: 1, maxArgs: 1, write: false },
    set: { minArgs: 2, maxArgs: 4, write: true },
    del: { minArgs: 1, maxArgs: 50, write: true },
    expire: { minArgs: 2, maxArgs: 2, write: true },
    ttl: { minArgs: 1, maxArgs: 1, write: false },
    hget: { minArgs: 2, maxArgs: 2, write: false },
    hset: { minArgs: 3, maxArgs: 99, write: true },
    lpush: { minArgs: 2, maxArgs: 50, write: true },
    rpush: { minArgs: 2, maxArgs: 50, write: true },
    lrange: { minArgs: 3, maxArgs: 3, write: false },
    sadd: { minArgs: 2, maxArgs: 50, write: true },
    smembers: { minArgs: 1, maxArgs: 1, write: false },
    zadd: { minArgs: 3, maxArgs: 99, write: true },
    zrange: { minArgs: 3, maxArgs: 5, write: false },
    incr: { minArgs: 1, maxArgs: 1, write: true },
    ping: { minArgs: 0, maxArgs: 1, write: false },
};
function describeCount(min, max) {
    if (min === max) {
        return `${min} ${min === 1 ? 'argument' : 'arguments'}`;
    }
    return min === 0 ? `at most ${max} ${max === 1 ? 'argument' : 'arguments'}` : `${min} to ${max} arguments`;
}
export function validateRedisCommand(command, args) {
    const normalized = command.toLowerCase();
    const policy = commandPolicies[normalized];
    if (!policy) {
        return {
            ok: false,
            reason: `${command.toUpperCase()} is not available over REST. Use a Redis client for it.`,
        };
    }
    if (args.length < policy.minArgs || args.length > policy.maxArgs) {
        return {
            ok: false,
            reason: `${normalized.toUpperCase()} needs ${describeCount(policy.minArgs, policy.maxArgs)}.`,
        };
    }
    if (args.some((value) => value.length > 16_384)) {
        return {
            ok: false,
            reason: 'An argument can have up to 16,384 characters over REST. Use a Redis client for larger values.',
        };
    }
    return {
        ok: true,
        command: normalized,
        write: policy.write,
    };
}
export const ALLOWED_REDIS_COMMANDS = Object.keys(commandPolicies);
//# sourceMappingURL=redis.js.map