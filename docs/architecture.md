# JoStrix Architecture

## Product slices

- `apps/web`: Next.js App Router marketing site and authenticated dashboard
- `apps/control-api`: Fastify control plane API, REST proxy, auth, billing, audit, and Swagger docs
- `apps/control-worker`: BullMQ worker for provisioning and metering aggregation
- `apps/runtime-agent`: trusted host-side provisioning API for Docker or future runtime adapters
- `packages/db`: Prisma schema, client, seed script, and encryption helpers
- `packages/config`: plan catalog, env validation, RBAC, and REST command policy
- `packages/runtime`: provisioning provider interface plus agent, Docker, and mock providers
- `packages/ui`: shared Tailwind-friendly UI components
- `packages/sdk-js`: thin JavaScript SDK for control-plane and REST access

## MVP runtime model

1. Users authenticate into the web app through Supabase Auth, and the control plane maintains secure browser cookies for JoStrix routes.
2. The control plane stores metadata in PostgreSQL.
3. A provisioning task is written for each database lifecycle action.
4. BullMQ workers pick up tasks and call the configured `ProvisioningProvider`.
5. The agent provider forwards host actions to `runtime-agent` when the control plane is deployed away from the runtime host.
6. The runtime agent starts isolated Valkey containers on the current host through the selected host provider.
7. The REST proxy authenticates requests, validates commands, meters traffic, and forwards allowed commands to the database runtime.
8. Metering jobs aggregate hourly usage rollups for dashboards and billing estimates.

## Current boundaries

- Control plane metadata: PostgreSQL
- Queue and async orchestration: Redis on a dedicated queue port
- Data plane runtime: isolated internal-only Dockerized Valkey instances on a single orchestrated host
- Runtime host boundary: `runtime-agent` authenticated with an internal token
- Authentication: secure cookies for browser sessions, hashed API keys for programmatic control-plane access
- REST data-plane auth: per-database hashed tokens
- Public access model: REST-first; raw Redis ports stay private in the MVP

## Deployment stages

1. `Vercel + Render + Contabo`
   `web` on Vercel, `control-api` and `control-worker` on Render, `runtime-agent` and database containers on Contabo.
2. `Vercel + Contabo`
   `web` on Vercel, all control-plane and runtime services on Contabo.
3. `Contabo only`
   `web`, `control-api`, `control-worker`, and `runtime-agent` all run behind a Contabo reverse proxy.

The codebase stays stable across those stages because app boundaries follow product roles, not hosting vendors.

## Evolution path

- Swap Docker host providers for Nomad, Kubernetes, or VM-backed providers without rewriting route handlers
- Add optional private-network or TLS-backed Redis protocol access without weakening the REST-first default
- Expand metering into rollup tables, invoice generation, and Stripe webhooks
- Move from single-host scheduling into multi-host placement and region-aware orchestration
