# JoStrix

JoStrix is a production-minded managed Redis/Valkey service with a premium Next.js dashboard, a Fastify control plane, async workers, and a host runtime layer. It runs on a single server.

## Architecture

### Repo structure

- `apps/web`: marketing site, auth flows, dashboard shell, and product pages
- `apps/control-api`: auth, projects, databases, REST proxy, billing, audit logs, and Swagger docs
- `apps/control-worker`: BullMQ provisioning and metering jobs
- `apps/runtime-agent`: host-resident provisioning API that owns Docker or future host adapters
- `packages/db`: Prisma schema, migrations, reference data, generated Prisma client
- `packages/config`: env validation, plans, RBAC, and safe Redis command policy
- `packages/runtime`: provisioning contracts plus agent, Docker, and mock providers
- `packages/ui`: shared UI components
- `packages/sdk-js`: lightweight JavaScript client
- `docs`: architecture, quickstart, deployment topology, API notes, and load test script
- `docs/production-runbook.md`: deployment, smoke testing, logs, backups, and recovery steps
- `deploy`: Dockerfile, Compose stack, and scripts for the single-command server deployment

### Service ownership

- `web` owns the browser experience.
- `control-api` owns synchronous control-plane traffic, auth, docs, REST proxying, and policy enforcement.
- `control-worker` owns async provisioning and metering work so queue consumers can scale separately from HTTP traffic.
- `runtime-agent` owns host-level runtime actions and is the only service that can reach Docker.

### Core flow

1. Users authenticate through Supabase Auth, and the control plane stores secure Supabase-backed session cookies for the browser.
2. Projects and databases are represented in PostgreSQL, which can run on Supabase Postgres.
3. Database creation writes a provisioning task and queues it with BullMQ.
4. The control worker calls the configured provisioning provider.
5. In production-minded layouts, the worker talks to `runtime-agent`, which launches isolated Valkey containers on the runtime host.
6. The REST proxy validates commands, enforces limits, and authenticates tokens. The worker meters REST and native Redis traffic from each database's own counters.
7. Billing summary pages estimate charges from the current plan and measured usage.

## Local setup

1. Create `.env` from the [template in the quickstart](docs/quickstart.md#environment).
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

## Deploy to a server

```bash
cp deploy/production.env.example deploy/production.env   # fill it in once
npm run deploy
```

This one command installs JoStrix on an Ubuntu or Debian server and applies changed settings. After that, every push to `main` is checked, compiled and deployed by GitHub Actions. See the [production runbook](docs/production-runbook.md) for requirements, administration, backups, and recovery.

## Security notes

- Browser auth uses Supabase-backed secure cookie sessions with CSRF protection for control-plane mutations.
- Password reset and email verification are delegated to Supabase Auth.
- Runtime secrets are encrypted at rest in PostgreSQL.
- Database REST tokens and control-plane API keys are stored hashed.
- The REST proxy only exposes an allowlisted command subset.
- Control-plane mutations are audited and rate limited.
- The runtime agent requires a dedicated internal token and is intended to live on trusted infrastructure.
- Each database runs in its own locked-down container. Clients connect over TLS or through the REST proxy.

## Tests

Unit tests cover pricing, permissions, metering, configuration, and the auth routes:

```bash
npm run test
```

With Docker running, this also tests provisioning against real Valkey containers:

```bash
RUNTIME_DOCKER_TESTS=1 npm test --workspace @jostrix/runtime
```

## Operating notes

- JoStrix runs on a single server and is designed to share it safely with other applications.
- Every customer database is backed up daily. See the [runbook](docs/production-runbook.md#recovery) for restores.
- Paid plans are sold through Stripe once it is [configured](docs/production-runbook.md#payments). Until then, plan requests arrive through the contact form and an administrator applies them in Service admin.
- Usage above the Usage-Based allowance is shown to customers as an estimate.

## Roadmap

1. Report overage to Stripe, so that extra usage is charged
2. Copies of the backups on a second server
3. Team invites and organization switching
4. More than one database host
