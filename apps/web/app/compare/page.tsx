import { Card, CardContent, CardHeader, CardTitle } from '@jostrix/ui';
import { PublicShell } from '@/components/layout/public-shell';

const comparisons = [
  ['Upstash', 'REST-first and edge-friendly. JoStrix positions around a clearer managed-host path and premium dashboard UX.'],
  ['Redis Cloud', 'Feature-rich enterprise platform. JoStrix focuses on a cleaner first-run experience and simpler product surface.'],
  ['Dragonfly Cloud', 'Performance-oriented Redis-compatible engine. JoStrix emphasizes control-plane clarity and API ergonomics.'],
  ['AWS ElastiCache', 'Native AWS integration and scale. JoStrix optimizes for DX and faster comprehension.'],
  ['Google Memorystore', 'Strong GCP-native story. JoStrix offers a more productized standalone platform experience.'],
  ['Aiven for Valkey', 'Open-source and multi-cloud friendly. JoStrix leans harder into UI quality and managed developer workflows.'],
];

export default function ComparePage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h1 className="text-4xl font-semibold text-white">Competitive positioning</h1>
        <p className="mt-4 max-w-3xl text-lg text-slate-400">
          JoStrix does not try to win by pretending other vendors are weak. It wins by being clearer,
          easier to adopt, and more cohesive for developer teams that value product quality.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {comparisons.map(([name, description]) => (
            <Card key={name}>
              <CardHeader>
                <CardTitle>{name}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-sm text-slate-400">{description}</CardContent>
            </Card>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
