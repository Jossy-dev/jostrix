# Contabo Notes

These notes describe the later migration stages where JoStrix moves from `Vercel + Render + Contabo` to `Vercel + Contabo`, and eventually to `Contabo only`.

## Recommended service split

- `apps/control-api`
- `apps/control-worker`
- `apps/runtime-agent`
- PostgreSQL
- queue Redis
- reverse proxy such as Caddy or Nginx

## Migration order

1. Move `control-api` to Contabo behind `api.jostrix.com`.
2. Move `control-worker` to the same private network.
3. Keep `runtime-agent` private and reachable from the control plane by internal URL.
4. When ready, move `web` from Vercel to Contabo behind `jostrix.com` and `app.jostrix.com`.

## Operational rules

- Keep bind host/port settings separate from public URLs.
- Keep `runtime-agent` off the public internet when possible.
- Run control-plane services independently so API traffic and background work can scale separately.
- Back up PostgreSQL independently from VPS snapshots.
- Treat queue Redis as infrastructure, not customer data-plane Redis.

## Runtime-agent checks

Verify the agent locally on the host:

```bash
curl http://127.0.0.1:4300/health
curl http://127.0.0.1:4300/ready
```

Check the systemd service:

```bash
sudo systemctl status jostrix-runtime-agent --no-pager
journalctl -u jostrix-runtime-agent -n 200 --no-pager
```

Check managed runtimes:

```bash
sudo docker ps --filter label=jostrix.managed=true
sudo docker volume ls --filter name=jostrix-data-
```

Use the production runbook in [docs/production-runbook.md](../../docs/production-runbook.md) for the full Render + Contabo deployment order and smoke test.
