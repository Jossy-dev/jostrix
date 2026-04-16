import { planCatalog } from '@jostrix/config';

export const marketingStats = [
  { label: 'Provision to ready', value: '< 30s' },
  { label: 'REST and Redis access', value: 'Dual-path' },
  { label: 'Single billable model', value: 'Clear usage' },
];

export const featureCards = [
  {
    title: 'Developer-first control plane',
    description:
      'Create projects, provision databases, rotate credentials, and inspect usage from a clean dashboard built for engineering teams.',
  },
  {
    title: 'Safe REST proxy',
    description:
      'Expose a curated Redis command surface with token auth, quota enforcement, and metering so teams can ship quickly without exposing raw admin ports.',
  },
  {
    title: 'Composable infrastructure path',
    description:
      'Start on one orchestrated host today, then grow into multiple regions, isolation modes, and orchestration backends without rewriting the control plane.',
  },
];

export const plans = Object.values(planCatalog);

export const faqs = [
  {
    question: 'Is JoStrix serverless?',
    answer:
      'For MVP, JoStrix focuses on managed provisioning with REST access and a clean control plane. The architecture keeps the door open for serverless-style scaling later.',
  },
  {
    question: 'Can I connect with standard Redis clients?',
    answer:
      'Yes. The product surfaces Redis-compatible connection details alongside the REST endpoint. The MVP keeps direct connectivity scoped to trusted environments.',
  },
  {
    question: 'How are limits enforced?',
    answer:
      'Each plan carries command, bandwidth, database-count, and storage ceilings. The REST proxy and control plane enforce those quotas and expose warnings in the dashboard.',
  },
];
