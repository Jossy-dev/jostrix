import { buildRedisUrl, type RedisEndpoint } from './connection';

export interface Snippet {
  key: string;
  label: string;
  code: string;
}

export interface ConnectionDetails {
  endpoint: RedisEndpoint;
  isTls: boolean;
  restUrl: string;
  password: string;
  token: string;
}

/** Ready-to-run examples. Each one writes a key and reads it back. */
export function connectionSnippets({ endpoint, isTls, restUrl, password, token }: ConnectionDetails): Snippet[] {
  // Placeholders such as `<password>` must stay readable, real passwords must be escaped.
  const url = password.startsWith('<')
    ? `${isTls ? 'rediss' : 'redis'}://default:${password}@${endpoint.host}:${endpoint.port}`
    : (buildRedisUrl(isTls ? 'rediss' : 'redis', endpoint, password) ?? '');

  return [
    { key: 'url', label: 'Connection URL', code: url },
    { key: 'cli', label: 'redis-cli', code: `redis-cli -u "${url}" set greeting hello` },
    {
      key: 'node',
      label: 'Node.js',
      code: `// npm install ioredis
import { Redis } from 'ioredis';

const redis = new Redis('${url}');

await redis.set('greeting', 'hello');
console.log(await redis.get('greeting'));
await redis.quit();`,
    },
    {
      key: 'python',
      label: 'Python',
      code: `# pip install redis
import redis

client = redis.from_url("${url}", decode_responses=True)

client.set("greeting", "hello")
print(client.get("greeting"))`,
    },
    {
      key: 'rest',
      label: 'REST',
      code: `curl -X POST "${restUrl}/set" \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{"args":["greeting","hello"]}'`,
    },
  ];
}

export function hideSecrets(code: string, secrets: (string | null | undefined)[]) {
  return secrets.reduce<string>((text, secret) => {
    if (!secret) {
      return text;
    }
    return text.replaceAll(encodeURIComponent(secret), '••••••••').replaceAll(secret, '••••••••');
  }, code);
}
