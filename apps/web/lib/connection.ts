export interface RedisEndpoint {
  host: string;
  /** Text in examples, where it is a placeholder. */
  port: number | string;
}

/** Builds the URL a Redis client needs, once both the endpoint and the password are known. */
export function buildRedisUrl(
  protocol: 'redis' | 'rediss',
  endpoint: RedisEndpoint | null | undefined,
  password: string | null | undefined,
) {
  return endpoint && password
    ? `${protocol}://default:${encodeURIComponent(password)}@${endpoint.host}:${endpoint.port}`
    : null;
}
