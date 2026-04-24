# Production Runbook

This runbook is the step-by-step path for the stage-1 deployment:

- `apps/web` on Vercel
- `apps/control-api` on Render
- `apps/control-worker` on Render
- `apps/runtime-agent` on Contabo
- Supabase Auth + Supabase Postgres for auth and metadata
- queue Redis on Render, Upstash, or Contabo

The MVP uses a REST-first public access model. Customer Redis-compatible runtimes stay private on the Contabo host.

## 1. Fill production environment variables

Before deploying, replace every documentation placeholder. The common ones are:

- `app.your-domain.com`
- `api.your-domain.com`
- `runtime.your-domain.com`
- `<project-ref>.supabase.co`
- `smoke-user@example.com`
- any token or secret value that still looks like `replace-me`, `changeme`, `dummy`, or `placeholder`

Each production service now fails fast at startup if these placeholder values are still present.

### Control API on Render

Required:

- `NODE_ENV=production`
- `WEB_URL=https://app.your-domain.com`
- `CONTROL_API_URL=https://api.your-domain.com`
- `DATABASE_URL=<Supabase Prisma runtime connection string>`
- `DIRECT_URL=<Supabase Prisma migration connection string>`
- `QUEUE_REDIS_URL=<queue Redis connection string>`
- `SUPABASE_URL=https://<project-ref>.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY=<publishable key>`
- `JWT_SECRET=<32+ chars>`
- `COOKIE_SECRET=<32+ chars>`
- `ENCRYPTION_KEY=<strong app encryption key>`
- `INTERNAL_API_TOKEN=<internal control-plane token>`
- `PROVISIONING_PROVIDER=agent`
- `RUNTIME_AGENT_URL=https://runtime.your-domain.com`
- `RUNTIME_AGENT_TOKEN=<same runtime-agent token configured on Contabo>`

Prisma connection guidance:

- `DATABASE_URL` should be the connection string your running app uses
- `DIRECT_URL` should be the connection string Prisma CLI uses for migrations
- for your Render-based long-lived services, use the Supabase session pooler with SSL enabled for `DATABASE_URL`
- prefer a true direct connection for `DIRECT_URL` if your host can reach it; otherwise use the session pooler there too

Optional:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_FREE_PLAN_PRICE_ID`
- `STRIPE_USAGE_PLAN_PRICE_ID`
- `STRIPE_FIXED_PLAN_PRICE_ID`

### Control Worker on Render

Required:

- `NODE_ENV=production`
- `DATABASE_URL=<Supabase Postgres connection string>`
- `QUEUE_REDIS_URL=<queue Redis connection string>`
- `ENCRYPTION_KEY=<same encryption key as control-api>`
- `INTERNAL_API_TOKEN=<same internal token>`
- `CONTROL_API_URL=https://api.your-domain.com`
- `PROVISIONING_PROVIDER=agent`
- `RUNTIME_AGENT_URL=https://runtime.your-domain.com`
- `RUNTIME_AGENT_TOKEN=<same runtime-agent token>`

### Runtime Agent on Contabo

Required:

- `NODE_ENV=production`
- `RUNTIME_AGENT_URL=https://runtime.your-domain.com`
- `RUNTIME_AGENT_LISTEN_HOST=127.0.0.1`
- `RUNTIME_AGENT_LISTEN_PORT=4300`
- `RUNTIME_AGENT_TOKEN=<shared runtime-agent token>`
- `RUNTIME_HOST_PROVIDER=docker`
- `DOCKER_BINARY=docker`
- `DOCKER_NETWORK=jostrix_runtime`
- `DOCKER_RUNTIME_IMAGE=valkey/valkey:8.1.5-alpine`

Recommended:

- keep the runtime agent behind Nginx and restrict it to the control plane when possible
- keep Redis ports closed publicly

## 2. Apply the production migration

The Render control API service is configured with:

- `preDeployCommand: npm run prisma:migrate:deploy`

That means each control API deploy applies committed Prisma migrations before the new release comes online.

If you need to run it manually from a trusted shell:

```bash
npm run prisma:migrate:deploy
```

Use committed migrations only in production. Do not use `prisma migrate dev` or `prisma db push` against production metadata.

## 3. Deploy order

1. Deploy `runtime-agent` on Contabo and verify:

```bash
curl https://runtime.your-domain.com/health
curl https://runtime.your-domain.com/ready
```

2. Deploy `control-api` on Render.

Verify:

```bash
curl https://api.your-domain.com/health
curl https://api.your-domain.com/ready
```

3. Deploy `control-worker` on Render.

4. Deploy `web` on Vercel with `NEXT_PUBLIC_API_BASE_URL` or equivalent app config pointed at the live control API.

## 4. Run the production smoke test

### Recommended path

Use a dedicated verified smoke-test account.

```bash
SMOKE_BASE_URL=https://api.your-domain.com \
SMOKE_MODE=login \
SMOKE_EMAIL=smoke-user@example.com \
SMOKE_PASSWORD='StrongPass123!' \
npm run smoke:e2e
```

### First-time signup path

```bash
SMOKE_BASE_URL=https://api.your-domain.com \
SMOKE_MODE=signup \
SMOKE_EMAIL=new-smoke-user@example.com \
SMOKE_PASSWORD='StrongPass123!' \
npm run smoke:e2e
```

If Supabase requires email verification, the script stops after signup and tells you to click the email confirmation link. After that, rerun in `login` mode.

### What the smoke test proves

- sign up or login
- session + CSRF flow
- project creation
- database creation
- provisioning to `READY`
- REST `SET`
- REST `GET`
- REST `DEL`
- credential rotation
- runtime health check
- database deletion

## 5. Operational checks

### Health endpoints

Control API:

- `GET /health` = liveness
- `GET /ready` = Postgres + queue Redis + runtime-agent dependency check

Runtime agent:

- `GET /health` = liveness
- `GET /ready` = Docker + runtime network readiness check

### Logs

Render:

- check both the `control-api` and `control-worker` log streams after deploy
- confirm the worker logs show `JoStrix control worker started`
- confirm there are no repeated authentication, queue, or runtime-agent errors

Contabo:

```bash
sudo systemctl status jostrix-runtime-agent --no-pager
journalctl -u jostrix-runtime-agent -n 200 --no-pager
sudo docker ps --filter label=jostrix.managed=true
```

### Restart behavior

- runtime containers now start with `--restart unless-stopped`
- `control-worker` exits on fatal unhandled errors so the hosting platform can restart it cleanly
- `runtime-agent` should stay under `systemd` on Contabo
- Render should restart the API and worker services automatically after failures

### Failure handling

- failed provisioning tasks mark the database `FAILED`
- task error messages are stored on `ProvisioningTask.errorMessage`
- runtime health checks update `Database.lastHealthCheckAt`
- readiness endpoints return `503` when a dependency is unhealthy

## 6. Backups and recovery plan

### Metadata and auth

Use Supabase-managed Postgres backups and point-in-time recovery for the control plane.

### Runtime containers

Each database now mounts a dedicated Docker volume:

- volume name: `jostrix-data-<database-id>`

That gives you persistent runtime storage and a clean backup target.

Example backup command:

```bash
sudo mkdir -p /var/backups/jostrix
sudo docker run --rm \
  -v jostrix-data-<database-id>:/source:ro \
  -v /var/backups/jostrix:/backup \
  alpine sh -c 'cd /source && tar czf /backup/<database-id>-$(date +%Y%m%d%H%M%S).tgz .'
```

Example restore flow:

```bash
sudo docker stop jostrix-<database-id>
sudo docker run --rm \
  -v jostrix-data-<database-id>:/target \
  -v /var/backups/jostrix:/backup \
  alpine sh -c 'cd /target && tar xzf /backup/<archive>.tgz'
sudo docker start jostrix-<database-id>
```

### VPS-level protection

- use Contabo backups as coarse-grained host protection
- do not treat VPS snapshots as the only database backup strategy
- keep metadata backups and runtime volume backups separate

### Queue Redis

- treat queue Redis as infrastructure, not customer data
- if queue Redis is lost, recreate it and let JoStrix rebuild future jobs from normal application activity
- do not rely on queue Redis as the only record of provisioning state because the source of truth remains PostgreSQL

## 7. Launch gate

Call the MVP launch-ready only after all of these are true:

- `https://api.your-domain.com/ready` returns `200`
- `https://runtime.your-domain.com/ready` returns `200`
- the smoke test passes end-to-end
- provisioning and deletion both complete in the worker
- at least one backup and one restore drill have been performed successfully
