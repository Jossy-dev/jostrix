import { PublicShell } from '@/components/layout/public-shell';

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-6 py-20">
        <h1 className="text-4xl font-semibold text-white">About JoStrix</h1>
        <p className="mt-6 text-lg leading-8 text-slate-300">
          JoStrix is built around a simple belief: infrastructure products can be technically serious and
          visually excellent at the same time. The MVP focuses on managed Redis/Valkey with a premium
          developer experience, safe defaults, and architecture that can scale into multi-host orchestration.
        </p>
      </section>
    </PublicShell>
  );
}
