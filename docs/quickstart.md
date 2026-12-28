# Quickstart

1. Create `.env` in the root of the repository from the [template below](#environment).
2. Start local infrastructure:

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

5. Start the apps:

```bash
npm run dev
```

`npm run dev` automatically prepares the local database schema and required reference data before the apps start.

6. Open `http://localhost:3000` and create an account with the Supabase email/password auth flow.

## Environment

```bash
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/jostrix
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:5432/jostrix
QUEUE_REDIS_URL=redis://127.0.0.1:6380/1

# From your Supabase project settings
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=

# Generate each one with: openssl rand -hex 32
COOKIE_SECRET=
ENCRYPTION_KEY=
INTERNAL_API_TOKEN=
RUNTIME_AGENT_TOKEN=

# docker creates real databases, mock only pretends to
PROVISIONING_PROVIDER=agent
RUNTIME_HOST_PROVIDER=docker

# Who can open Service admin
ADMIN_EMAILS=you@example.com
```

## Default local ports

- Web: `3000`
- Control API: `4000`
- Runtime agent: `4300`
- PostgreSQL: `5432`
- Queue Redis: `6380`

## Notes

- The default local topology is `web -> control-api -> control-worker -> runtime-agent`.
- `PROVISIONING_PROVIDER=agent` keeps the control plane ready for remote runtime hosts from day one.
- Set `RUNTIME_HOST_PROVIDER=docker` when you want the runtime agent to provision real local containers.
- Supabase handles signup, login, password recovery, and email verification.
- REST proxy access uses session auth or per-database REST tokens.
- With real containers, each database is published on a loopback port (7400-7900) for local Redis clients.
