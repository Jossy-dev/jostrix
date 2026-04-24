import { PublicShell } from '@/components/layout/public-shell';

export default function RedisCompatibilityPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-6 py-20">
        <h1 className="text-4xl font-semibold text-white">Redis compatibility</h1>
        <div className="mt-6 space-y-6 text-slate-300">
          <p>
            JoStrix runs Redis-compatible Valkey containers internally, but the MVP keeps those runtimes on a
            private network. Public traffic goes through the REST gateway, which authenticates requests,
            validates commands, and meters usage without exposing raw Redis ports.
          </p>
          <p>
            That means your application can use Redis semantics today while the infrastructure stays closer to
            an Upstash-style control plane: private runtime containers, public HTTPS access, and one place to
            manage credentials and usage.
          </p>
          <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-black/30 p-5 text-sm text-sky-100">
            <code>{`curl -X POST "https://api.jostrix.dev/rest/<database-id>/ping" \\
  -H "Authorization: Bearer <rest-token>" \\
  -H "Content-Type: application/json" \\
  -d '{"args":[]}'`}</code>
          </pre>
        </div>
      </section>
    </PublicShell>
  );
}
