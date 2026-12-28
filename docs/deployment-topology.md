# Deployment Topology

The supported production setup is a single server, described in the [production runbook](production-runbook.md).

The services only depend on each other through URLs and tokens, so they can be separated later without code changes:

| Service | Needs | Can move to |
| --- | --- | --- |
| `web` | the public API address | any Node.js host |
| `control-api` | Postgres, the queue, the runtime agent, Supabase | any Node.js host |
| `control-worker` | Postgres, the queue, the runtime agent | any Node.js host, and only one copy at a time |
| `runtime-agent` | Docker on the machine that runs the databases | must stay on that machine |

## Rules when splitting services

- Reach the runtime agent over a private network or HTTPS. Never expose it to the internet directly.
- Keep provider-specific code in `packages/runtime` and `apps/runtime-agent`.
