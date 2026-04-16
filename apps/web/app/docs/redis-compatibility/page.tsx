import { PublicShell } from '@/components/layout/public-shell';

export default function RedisCompatibilityPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-6 py-20">
        <h1 className="text-4xl font-semibold text-white">Redis compatibility</h1>
        <div className="mt-6 space-y-6 text-slate-300">
          <p>
            JoStrix databases expose standard Redis-compatible endpoints. For MVP, direct connectivity is
            designed for trusted networks and local development, while the REST proxy is the safest
            internet-facing integration point.
          </p>
          <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-black/30 p-5 text-sm text-sky-100">
            <code>{`redis-cli -u redis://default:<password>@127.0.0.1:6450 PING`}</code>
          </pre>
        </div>
      </section>
    </PublicShell>
  );
}
