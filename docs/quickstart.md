# Quickstart

1. Copy `.env.example` to `.env` and fill in your Supabase project URL, service-role key, database URL, and strong local secrets.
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
- Database runtimes stay private in the MVP; use the REST proxy for public command traffic.
