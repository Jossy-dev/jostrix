# JoStrix Architecture

## Product slices

- `apps/web`: Next.js App Router marketing site and authenticated dashboard
- `apps/control-api`: Fastify control plane API, REST proxy, auth, billing, audit, and Swagger docs
- `apps/control-worker`: BullMQ worker for provisioning and metering aggregation
- `apps/runtime-agent`: trusted host-side provisioning API for Docker or future runtime adapters
- `packages/db`: Prisma schema, migrations, client, and reference data
- `packages/config`: plan catalog, env validation, RBAC, and REST command policy
- `packages/runtime`: provisioning provider interface plus agent, Docker, and mock providers
- `packages/ui`: shared Tailwind-friendly UI components
- `packages/sdk-js`: thin JavaScript SDK for control-plane and REST access

## Runtime model

1. Users authenticate into the web app through Supabase Auth, and the control plane maintains secure browser cookies for JoStrix routes.
2. The control plane stores metadata in PostgreSQL.
3. A provisioning task is written for each database lifecycle action.
4. BullMQ workers pick up tasks and call the configured `ProvisioningProvider`.
5. The agent provider forwards host actions to `runtime-agent` when the control plane is deployed away from the runtime host.
6. The runtime agent starts isolated Valkey containers on the current host through the selected host provider.
7. The REST proxy authenticates requests, validates commands, enforces limits, and forwards allowed commands to the database runtime.
8. Every 30 seconds the worker reads each database's own counters and adds the difference to hourly rollups and monthly totals. REST and native Redis traffic are therefore counted the same way.

## Current boundaries

- Control plane metadata: PostgreSQL
- Queue and async orchestration: Redis on a dedicated queue port
- Data plane runtime: one hardened Valkey container per database on a single host
- Runtime host boundary: `runtime-agent` authenticated with an internal token
- Authentication: secure cookies for browser sessions, hashed API keys for programmatic control-plane access
- REST data-plane auth: per-database hashed tokens
- Public access: Redis over TLS and REST; plaintext Redis stays on the private container network
- Administration: confirmed users listed in `ADMIN_EMAILS` can manage every workspace at `/app/admin`

## Evolution path

- Swap Docker host providers for Nomad, Kubernetes, or VM-backed providers without rewriting route handlers
- Report metered overage to Stripe on top of the usage rollups. Plans already follow subscriptions through `/billing/webhook`.
- Move from single-host scheduling into multi-host placement and region-aware orchestration
