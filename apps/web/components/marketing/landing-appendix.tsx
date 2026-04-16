'use client';

import Link from 'next/link';
import { CheckCircle2, LockKeyhole, Scale, ShieldCheck, Workflow } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';
import { faqs } from '@/lib/content';

const securityPoints = [
  'Database credentials remain tied to tracked runtime records before access is presented in the UI.',
  'Browser sessions use secure cookies and CSRF protections instead of local-storage tokens.',
  'REST command execution is constrained to a safe subset with quota-aware enforcement.',
  'Audit coverage follows destructive actions so teams can trace sensitive changes.',
];

const comparisonRows = [
  [
    'Upstash',
    'Very strong serverless and REST-first posture. JoStrix focuses on a clearer control plane and a deliberate managed-host rollout path.',
  ],
  [
    'Redis Cloud',
    'Deep enterprise maturity and a broad feature set. JoStrix optimizes for product clarity and a cleaner first-run experience.',
  ],
  [
    'Dragonfly Cloud',
    'Performance-oriented Redis compatibility story. JoStrix centers the control plane, DX, and rollout flexibility across providers.',
  ],
  [
    'Aiven for Valkey',
    'Strong open-source managed infrastructure posture. JoStrix leans into product polish and developer-facing workflow design.',
  ],
];

export function LandingAppendix() {
  return (
    <div className="mx-auto max-w-7xl space-y-16 px-6 py-16">
      <section className="grid gap-6 lg:grid-cols-[1.02fr_0.98fr]">
        <Card className="overflow-hidden">
          <CardHeader>
            <Badge tone="info" className="w-fit rounded-full px-4 py-2">
              Security
            </Badge>
            <CardTitle className="mt-4 text-3xl">Security defaults that stay understandable.</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7">
              The platform starts from a control-plane-first posture, then layers access, credentials, and
              runtime activity around that source of truth.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {securityPoints.map((item) => (
              <div key={item} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0d1621] p-4 text-sm text-slate-300">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-white" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Badge tone="info" className="w-fit rounded-full px-4 py-2">
              Compare
            </Badge>
            <CardTitle className="mt-4 text-3xl">A fair position in the market.</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7">
              JoStrix is positioned around clarity, rollout flexibility, and product coherence rather than
              claiming every enterprise feature on day one.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {comparisonRows.map(([name, body], index) => {
              const Icon = index % 2 === 0 ? Scale : Workflow;

              return (
                <div key={name} className="rounded-2xl border border-white/10 bg-[#0d1621] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-white">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="font-medium text-white">{name}</div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-400">{body}</p>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        {[
          {
            icon: LockKeyhole,
            title: 'Runtime access with guardrails',
            body: 'Expose credentials and tokens only after the control plane has a trackable record of the database lifecycle.',
          },
          {
            icon: Workflow,
            title: 'Control plane organized for migration',
            body: 'Start with Vercel + Render + Contabo today, then move services closer together without rewriting product boundaries.',
          },
          {
            icon: CheckCircle2,
            title: 'Usage visibility before billing pain',
            body: 'Keep commands, storage, and bandwidth visible while pricing stays understandable for developers and operators.',
          },
        ].map(({ icon: Icon, title, body }) => (
          <Card key={title}>
            <CardContent className="space-y-3 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-white">
                <Icon className="h-5 w-5" />
              </div>
              <div className="text-lg font-semibold text-white">{title}</div>
              <div className="text-sm leading-6 text-slate-400">{body}</div>
            </CardContent>
          </Card>
        ))}
      </section>

      <section>
        <div className="mb-8 max-w-2xl">
          <Badge tone="info" className="rounded-full px-4 py-2">
            FAQs
          </Badge>
          <h2 className="mt-5 text-3xl font-semibold text-white sm:text-4xl">
            Questions teams ask before committing infrastructure.
          </h2>
        </div>
        <div className="grid gap-4">
          {faqs.map((faq) => (
            <Card key={faq.question}>
              <CardHeader>
                <CardTitle className="text-xl">{faq.question}</CardTitle>
                <CardDescription className="text-base leading-7">{faq.answer}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <Card className="overflow-hidden border-white/10 bg-[#0d1621]">
          <CardContent className="flex flex-col items-start gap-6 p-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold text-white">Start free and keep the rollout path clear.</h2>
              <p className="mt-3 text-lg leading-8 text-slate-300">
                JoStrix is built for teams that want managed Redis/Valkey without turning the control plane
                into another source of operational confusion.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup">
                <Button size="lg">Create account</Button>
              </Link>
              <Link href="/contact-sales">
                <Button variant="secondary" size="lg">
                  Talk to sales
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
