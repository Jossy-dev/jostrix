declare const commandPolicies: {
    readonly get: {
        readonly minArgs: 1;
        readonly maxArgs: 1;
        readonly write: false;
    };
    readonly set: {
        readonly minArgs: 2;
        readonly maxArgs: 4;
        readonly write: true;
    };
    readonly del: {
        readonly minArgs: 1;
        readonly maxArgs: 50;
        readonly write: true;
    };
    readonly expire: {
        readonly minArgs: 2;
        readonly maxArgs: 2;
        readonly write: true;
    };
    readonly ttl: {
        readonly minArgs: 1;
        readonly maxArgs: 1;
        readonly write: false;
    };
    readonly hget: {
        readonly minArgs: 2;
        readonly maxArgs: 2;
        readonly write: false;
    };
    readonly hset: {
        readonly minArgs: 3;
        readonly maxArgs: 99;
        readonly write: true;
    };
    readonly lpush: {
        readonly minArgs: 2;
        readonly maxArgs: 50;
        readonly write: true;
    };
    readonly rpush: {
        readonly minArgs: 2;
        readonly maxArgs: 50;
        readonly write: true;
    };
    readonly lrange: {
        readonly minArgs: 3;
        readonly maxArgs: 3;
        readonly write: false;
    };
    readonly sadd: {
        readonly minArgs: 2;
        readonly maxArgs: 50;
        readonly write: true;
    };
    readonly smembers: {
        readonly minArgs: 1;
        readonly maxArgs: 1;
        readonly write: false;
    };
    readonly zadd: {
        readonly minArgs: 3;
        readonly maxArgs: 99;
        readonly write: true;
    };
    readonly zrange: {
        readonly minArgs: 3;
        readonly maxArgs: 5;
        readonly write: false;
    };
    readonly incr: {
        readonly minArgs: 1;
        readonly maxArgs: 1;
        readonly write: true;
    };
    readonly ping: {
        readonly minArgs: 0;
        readonly maxArgs: 1;
        readonly write: false;
    };
};
export type AllowedRedisCommand = keyof typeof commandPolicies;
export declare function validateRedisCommand(command: string, args: string[]): {
    readonly ok: false;
    readonly reason: `${string} is not available over REST. Use a Redis client for it.`;
    readonly command?: never;
    readonly write?: never;
} | {
    readonly ok: false;
    readonly reason: `${string} needs ${string}.`;
    readonly command?: never;
    readonly write?: never;
} | {
    readonly ok: false;
    readonly reason: "An argument can have up to 16,384 characters over REST. Use a Redis client for larger values.";
    readonly command?: never;
    readonly write?: never;
} | {
    readonly ok: true;
    readonly command: "set" | "get" | "del" | "expire" | "ttl" | "hget" | "hset" | "lpush" | "rpush" | "lrange" | "sadd" | "smembers" | "zadd" | "zrange" | "incr" | "ping";
    readonly write: boolean;
    readonly reason?: never;
};
export declare const ALLOWED_REDIS_COMMANDS: AllowedRedisCommand[];
export {};
//# sourceMappingURL=redis.d.ts.map