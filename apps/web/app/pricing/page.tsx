import type { Metadata } from 'next';
import Link from 'next/link';
import { planCatalog, type PlanPolicy } from '@jostrix/config';
import { buttonClasses } from '@jostrix/ui';
import { PublicShell } from '@/components/layout/public-shell';
import { Plus, Check } from 'lucide-react';
import { planFacts } from '@/components/plans/plan-facts';
import {
  formatCompactNumber,
  formatExactCurrency,
  formatMegabytes,
  formatNumber,
} from '@/lib/utils';

export const metadata: Metadata = {
  alternates: { canonical: '/pricing' },
  title: 'Pricing',
  description:
    'Compare JoStrix plans: commands, memory, bandwidth and the price of extra usage. Start free, without a card.',
};

const plans = Object.values(planCatalog);
const comparedPlans = plans.filter((plan) => !plan.enterpriseContact);
const { usage } = planCatalog;

const rows: { label: string; value: (plan: PlanPolicy) => string }[] = [
  { label: 'Price', value: (plan) => `$${plan.monthlyPriceUsd} a month` },
  {
    label: 'Commands included',
    value: (plan) => `${formatCompactNumber(plan.monthlyCommands)} a month`,
  },
  {
    label: 'More commands',
    value: (plan) =>
      plan.overagePer100kCommandsUsd
        ? `${formatExactCurrency(plan.overagePer100kCommandsUsd)} per 100K`
        : 'With a larger plan',
  },
  { label: 'Bandwidth', value: (plan) => `${formatMegabytes(plan.monthlyBandwidthMb)} a month` },
  { label: 'More bandwidth', value: () => 'With a larger plan' },
  { label: 'Databases', value: (plan) => formatNumber(plan.maxDatabases) },
  { label: 'Memory per database', value: (plan) => formatMegabytes(plan.databaseMemoryMb) },
  { label: 'Storage in total', value: (plan) => formatMegabytes(plan.storageMb) },
  {
    label: 'More storage',
    value: (plan) =>
      plan.storageOveragePerGbUsd
        ? `${formatExactCurrency(plan.storageOveragePerGbUsd)} per GB`
        : 'With a larger plan',
  },
  { label: 'Backups', value: () => 'Daily, kept for 14 days' },
  {
    label: 'REST requests per second',
    value: (plan) => `${formatNumber(plan.restRps)} per database`,
  },
  { label: 'Support', value: (plan) => plan.support },
];

const questions = [
  {
    question: 'What counts as a command?',
    answer:
      'Every command a database runs, from a Redis client or over REST. Job queues such as BullMQ and Sidekiq send commands even while they wait for work, so an idle worker uses up part of the allowance.',
  },
  {
    question: 'What happens when I reach a limit?',
    answer: `Your data is always kept. Commands and bandwidth are counted for the whole workspace. When either is used up, its databases pause until the first day of the next month (UTC) or until you change plans. On the ${usage.name} plan, databases keep running past the command allowance and extra commands are charged. Bandwidth has a fixed limit on every plan.`,
  },
  {
    question: 'What happens when a database is full?',
    answer:
      'Your keys stay in place, and reading and deleting keep working. New writes return an error until you free some memory or move to a larger plan.',
  },
  {
    question: 'How do I change or cancel a plan?',
    answer:
      'Open Billing in the dashboard. You can move to a smaller plan once your databases fit its limits. Your data stays where it is.',
  },
];

export default function PricingPage() {
  return (
    <PublicShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: questions.map(({ question, answer }) => ({
              '@type': 'Question',
              name: question,
              acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
          }),
        }}
      />
      <div className="wrap pricing-page page-section space-y-16">
        <div>
          <div className="kicker">Plans and limits</div>
          <h1 className="page-title">Pricing</h1>
          <p className="mt-4 text-lg text-copy">
            Every account starts on the Free plan, without a card. Prices are in US dollars.
          </p>
          <ul className="plans mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => (
              <li
                key={plan.key}
                className="flex min-w-0 flex-col gap-6 rounded-xl border border-line bg-surface p-6"
              >
                <div>
                  <h2 className="font-semibold text-ink">{plan.name}</h2>
                  <div className="price">
                    {plan.enterpriseContact ? (
                      'Custom'
                    ) : (
                      <>
                        <strong>${plan.monthlyPriceUsd}</strong> / month
                      </>
                    )}
                  </div>
                  <div className="rate">
                    {plan.overagePer100kCommandsUsd
                      ? 'Plus usage above the allowance'
                      : plan.enterpriseContact
                        ? 'Agreed limits'
                        : 'No overage charges'}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-copy">{plan.tagline}</p>
                </div>
                <ul className="mb-auto space-y-3 text-sm text-copy">
                  {planFacts(plan).map((fact) => (
                    <li key={fact} className="flex gap-2">
                      <Check className="mt-0.5 shrink-0 text-accent" size={16} />
                      {fact}
                    </li>
                  ))}
                </ul>
                {plan.enterpriseContact ? (
                  <Link href="/contact" className={buttonClasses({ variant: 'secondary' })}>
                    Contact us
                  </Link>
                ) : plan.key === 'free' ? (
                  <Link href="/signup" className={buttonClasses()}>
                    Start free
                  </Link>
                ) : (
                  <Link href="/app/billing" className={buttonClasses({ variant: 'secondary' })}>
                    Choose {plan.name}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        <section aria-labelledby="limits-title">
          <h2 id="limits-title" className="text-2xl font-semibold text-ink">
            Limits
          </h2>
          <div
            className="comparison mt-6 overflow-x-auto rounded-xl border border-line"
            tabIndex={0}
          >
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink">
                  <th scope="col" className="px-5 py-4 font-medium">
                    <span className="sr-only">Limit</span>
                  </th>
                  {comparedPlans.map((plan) => (
                    <th key={plan.key} scope="col" className="px-5 py-4 font-medium">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-copy">
                {rows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row" className="px-5 py-3 font-normal text-muted">
                      {row.label}
                    </th>
                    {comparedPlans.map((plan) => (
                      <td data-label={plan.name} key={plan.key} className="px-5 py-3">
                        {row.value(plan)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="questions-title" className="faq split">
          <h2 id="questions-title" className="text-2xl font-semibold text-ink">
            Questions
          </h2>
          <div>
            {questions.map((item) => (
              <details key={item.question}>
                <summary>
                  {item.question}
                  <Plus size={19} />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
