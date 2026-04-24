# JoStrix

JoStrix is a production-minded managed Redis/Valkey MVP with a premium Next.js dashboard, a Fastify control plane, async workers, and a host runtime layer designed to scale from a single VPS into a larger orchestration platform.

## Architecture

### Repo structure

- `apps/web`: marketing site, auth flows, dashboard shell, and product pages
- `apps/control-api`: auth, projects, databases, REST proxy, billing, audit logs, and Swagger docs
- `apps/control-worker`: BullMQ provisioning and metering jobs
- `apps/runtime-agent`: host-resident provisioning API that owns Docker or future host adapters
- `packages/db`: Prisma schema, seed script, encryption helpers, generated Prisma client
- `packages/config`: env validation, plans, RBAC, and safe Redis command policy
- `packages/runtime`: provisioning contracts plus agent, Docker, and mock providers
- `packages/ui`: shared UI components
- `packages/sdk-js`: lightweight JavaScript client
- `docs`: architecture, quickstart, deployment topology, API notes, and load test script
- `docs/production-runbook.md`: deployment, smoke testing, logs, backups, and recovery steps
- `infra/docker`: local compose reference
- `infra/render`: phase-1 Render blueprint examples for the control plane
- `infra/contabo`: notes for moving the control plane and web stack onto Contabo later

### Service ownership

- `web` owns the browser experience and can move between Vercel and self-hosted delivery without changing the control plane.
- `control-api` owns synchronous control-plane traffic, auth, docs, REST proxying, and policy enforcement.
- `control-worker` owns async provisioning and metering work so queue consumers can scale separately from HTTP traffic.
- `runtime-agent` owns host-level runtime actions and is the boundary that lets JoStrix move from local Docker to Contabo hosts, Render-connected hosts, or future orchestrators without rewriting control-plane routes.

### Deployment progression

1. `Vercel + Render + Contabo`
   `web` on Vercel, `control-api` and `control-worker` on Render, `runtime-agent` plus runtime containers on Contabo.
2. `Vercel + Contabo`
   `web` stays on Vercel while `control-api`, `control-worker`, and `runtime-agent` run on Contabo.
3. `Contabo only`
   All four apps run on Contabo behind a reverse proxy.

This repo is organized around those roles instead of providers so each stage is a deployment move rather than a rewrite.

### Core flow

1. Users authenticate through Supabase Auth, and the control plane stores secure Supabase-backed session cookies for the browser.
2. Projects and databases are represented in PostgreSQL, which can run on Supabase Postgres.
3. Database creation writes a provisioning task and queues it with BullMQ.
4. The control worker calls the configured provisioning provider.
5. In production-minded layouts, the worker talks to `runtime-agent`, which launches isolated Valkey containers on the runtime host.
6. The REST proxy validates commands, enforces quotas, authenticates tokens, and meters usage.
7. Billing summary pages estimate charges from the current plan and measured usage.

## Local setup

1. Copy `.env.example` to `.env`.
   Fill in your Supabase project URL, publishable key, service-role key, and database connection string before starting the apps.
2. Start dependencies:

```bash
docker compose up -d
```

3. Install dependencies:

```bash
npm install
```

4. Bootstrap the local database:

```bash
npm run db:setup
```

If you are working on schema changes locally and need to create a new migration, use:

```bash
npm run prisma:migrate -- --name your-migration-name
```

5. Start the monorepo:

```bash
npm run dev
```

`npm run dev` now runs a non-destructive local prepare step first. It syncs the schema for local development and bootstraps required catalog data such as plans, permissions, regions, and the default runtime host.

The backend services load the nearest repo-level `.env` automatically during local development, so you do not need to manually export variables before starting the monorepo.
The Prisma scripts also load the repo `.env` automatically and work even if the project folder path contains spaces.
Use a Supabase Postgres connection string for `DATABASE_URL` and configure Supabase email templates so confirmation and recovery links can redirect back to `WEB_URL`.

If you have stale local dev processes or a corrupted Next cache, use:

```bash
npm run dev:reset
npm run dev
```

Or in one step:

```bash
npm run dev:fresh
```

If you want to run the local prepare step on its own, use:

```bash
npm run db:prepare
```

Default local ports:

- Web: `3000`
- Control API: `4000`
- Runtime agent: `4300`
- PostgreSQL: `5432`
- Queue Redis: `6380`

The default local setup keeps `PROVISIONING_PROVIDER=agent` and `RUNTIME_HOST_PROVIDER=mock`. Switch `RUNTIME_HOST_PROVIDER=docker` once you have a Docker daemon available and want real local container provisioning.

## Security notes

- Browser auth uses Supabase-backed secure cookie sessions with CSRF protection for control-plane mutations.
- Password reset and email verification are delegated to Supabase Auth.
- Runtime secrets are encrypted at rest in PostgreSQL.
- Database REST tokens and control-plane API keys are stored hashed.
- The REST proxy only exposes an allowlisted command subset.
- Control-plane mutations are audited and rate limited.
- The runtime agent requires a dedicated internal token and is intended to live on trusted infrastructure.
- Database runtimes stay on a private network in the MVP; public traffic goes through the REST proxy and control plane.

## Tests

The repo includes unit coverage for pricing, command validation, mock provisioning, core utilities, and Supabase-backed auth routes:

```bash
npm run test
```

Production deployment and smoke-test steps live in [docs/production-runbook.md](docs/production-runbook.md).

## Known limitations

- Single-host orchestration only
- Public data-plane access is REST-first today; private Redis protocol gateways and TLS termination are future work
- Team invites and organization switching are scaffolded but not fully surfaced in UI
- Stripe checkout is real when keys are configured, otherwise it falls back to a mock checkout path
- Metering aggregation is basic hourly rollup logic

## Roadmap

- Multi-host scheduling and placement
- Optional private Redis protocol gateways and TLS termination
- Backup and snapshot execution
- Full Stripe webhook lifecycle
- Invite flows, organization switching, and richer RBAC surfaces
- Deeper observability and admin tooling
