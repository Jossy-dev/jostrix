import { PublicShell } from '@/components/layout/public-shell';

export default function RestApiDocsPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-6 py-20">
        <h1 className="text-4xl font-semibold text-white">REST API quickstart</h1>
        <div className="mt-6 space-y-6 text-slate-300">
          <p>
            Use the REST proxy when you want Redis semantics through standard HTTP tooling. Every request
            is authenticated, validated against the allowed command list, metered, and checked against plan
            quotas.
          </p>
          <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-black/30 p-5 text-sm text-sky-100">
            <code>{`POST /api/rest/:databaseId/get
Authorization: Bearer jxrt_...
Content-Type: application/json

{"args":["session:42"]}`}</code>
          </pre>
          <p>Supported commands: GET, SET, DEL, EXPIRE, TTL, HGET, HSET, LPUSH, RPUSH, LRANGE, SADD, SMEMBERS, ZADD, ZRANGE, INCR, and PING.</p>
        </div>
      </section>
    </PublicShell>
  );
}
