# Deployment Topology

JoStrix is structured around runtime roles so it can move across hosting providers without changing core code boundaries.

## Service roles

- `apps/web`
  Public marketing site and dashboard UI.
- `apps/control-api`
  Public control-plane HTTP API, browser auth, REST proxy, billing, and docs.
- `apps/control-worker`
  Background provisioning and metering jobs.
- `apps/runtime-agent`
  Private host-side API that performs trusted runtime actions like creating and deleting database containers.

## Stage 1: Vercel + Render + Contabo

- `web` on Vercel
- `control-api` on Render
- `control-worker` on Render
- `runtime-agent` on Contabo
- PostgreSQL on Render, Neon, Supabase, or Contabo
- Queue Redis on Upstash, Render Key Value, or Contabo
- Customer database containers on Contabo

Why it works:

- The control plane only needs `RUNTIME_AGENT_URL` and `RUNTIME_AGENT_TOKEN` to reach the host layer.
- `runtime-agent` can stay close to Docker and host networking.
- `web` can keep using Vercel rewrites against the public control API URL.

## Stage 2: Vercel + Contabo

- `web` stays on Vercel
- `control-api`, `control-worker`, and `runtime-agent` move to Contabo
- Reverse proxy exposes `api.jostrix.com`
- Private networking or loopback links the control plane to the runtime agent

Why it works:

- `control-api` and `control-worker` already run as independent services.
- Moving them off Render does not change the provisioning contract or frontend behavior.

## Stage 3: Contabo only

- `web`, `control-api`, `control-worker`, and `runtime-agent` all run on Contabo
- A reverse proxy serves `jostrix.com`, `app.jostrix.com`, and `api.jostrix.com`
- Optional CDN can be added later without changing app ownership

Why it works:

- The web app is isolated from control-plane internals.
- The runtime layer remains its own deployable service even when everything runs on one VPS or multiple hosts.

## Migration rules

- Keep public URLs and listen host/port settings separate.
- Treat `runtime-agent` as a trusted internal service, not a public endpoint.
- Keep provisioning logic out of `control-api`.
- Scale `control-worker` independently from `control-api`.
- Keep provider-specific logic inside `packages/runtime` and `apps/runtime-agent`.
