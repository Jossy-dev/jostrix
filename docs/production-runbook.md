# Production Runbook

JoStrix runs on one Ubuntu or Debian server. Caddy serves HTTPS, Docker Compose runs the control plane, and every customer database gets its own container.

```text
internet ── 443 ──> Caddy ──> web            (127.0.0.1:4710)
                       └────> control API     (127.0.0.1:4711, public path /api)
internet ── 7400-7900 (TLS) ──> one Valkey container per customer database

control API, worker ──> runtime agent ──> Docker
control API, worker ──> Postgres, queue    (private network, no public ports)
```

## Requirements

- A server you can reach over SSH as root, with about 600 MB of free memory plus swap.
- Docker running on your own computer. The code is compiled there, because that needs more memory than a small server has.
- A domain whose A records for both `example.com` and `www.example.com` point at the server.
- Ports 80, 443 and 7400-7900 open in any firewall your hosting provider runs in front of the server.
- A Supabase project. Under Authentication > URL Configuration set the Site URL to `https://example.com` and add these redirect URLs:
  - `https://example.com/verify-email`
  - `https://example.com/reset-password`

Supabase's built-in email sender only allows a few messages per hour. Configure your own SMTP server in Supabase before inviting real users.

Some mail providers open links to scan them, which uses up Supabase's default one-time links before the reader clicks. To avoid that, set the link in these templates under Authentication > Email Templates:

- Reset password: `{{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}&type=recovery`
- Confirm signup: `{{ .SiteURL }}/verify-email?token_hash={{ .TokenHash }}&type=email`

### Keeping a free project active

Supabase [pauses free projects](https://supabase.com/docs/guides/platform/free-project-pausing) that get too few database requests in a week, and nobody can sign in while the project is paused. `jostrix-supabase-awake.timer` therefore runs one small query every two hours. Check it with `journalctl -u jostrix-supabase-awake`.

Supabase does not publish the exact limit, and only a paid plan rules a pause out. It emails the project owner about a week before a pause. To restart a paused project, open it in the Supabase dashboard and choose **Resume project**.

## Deploy

```bash
cp deploy/production.env.example deploy/production.env   # then fill it in, first time only
npm run deploy
```

The same command installs the first version and every update. It:

1. compiles the code on your computer and sends only the files that changed;
2. installs Docker and Caddy if they are missing;
3. builds the images on the server, which downloads the public dependencies itself;
4. generates the server's passwords and keys on the first run and keeps them afterwards;
5. adds a JoStrix site to Caddy without touching the other sites on the server;
6. backs up the database, applies migrations, and restarts the services;
7. waits until every health check passes and the public address answers.

### Automatic deployment from GitHub

After the first installation, every push to `main` deploys itself. [The workflow](../.github/workflows/release.yml) runs the checks, compiles the code, and puts the result on the `release` branch. The server looks at that branch every minute and installs a new version with the same steps as above. The workflow turns green once the public address runs the new version, and red if that takes longer than 15 minutes.

GitHub stores no password or key of the server. The server reads the repository with its own read-only key, `/opt/jostrix/github_key`, listed under **Settings > Deploy keys** on GitHub. Without that key only `npm run deploy` installs updates.

- Settings in `deploy/production.env` are not on GitHub. After changing them, run `npm run deploy`.
- To install the same code again, run the workflow again.
- To see what happened on the server: `journalctl -u jostrix-release`.

Anyone who can push to `main` or `release` can run code on the server, so protect the GitHub accounts with access.

### If a deployment fails

It stops with an error at the first step that fails. An update restarts the control plane for a few seconds. Customer databases keep running.

## Administrators

Everyone listed in `ADMIN_EMAILS` can open **Service admin** (`/app/admin`) after signing up and confirming that email address. Administrators can change a workspace's plan, suspend, resume or delete databases, disable users, and answer messages from the contact form. To change the list, edit `deploy/production.env` and deploy again.

## Contact form

Messages sent at `/contact` are stored in the database and appear under **Messages** in Service admin.

[Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) keeps bots out, and each address can send five messages every ten minutes. The form stays closed until Turnstile is set up:

1. In Cloudflare, open **Turnstile**, add a widget in **Managed** mode, and enter your domain as its hostname.
2. Copy the site key and secret key to `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in `deploy/production.env`.
3. Run `npm run deploy`.

To get a phone notification for each message, install the [ntfy](https://ntfy.sh) app, subscribe to a long random topic name, and set `NTFY_TOPIC_URL=https://ntfy.sh/<topic>`. Notifications only say that a message arrived, because anyone who knows the topic name can read them.

Local development uses Cloudflare's public test keys, which let everyone through. Production refuses to start with them.

## Payments

Paid plans stay closed until Stripe is configured. Customers then see **Contact us** in place of a buy button.

1. In Stripe, create a recurring price for the Usage-Based and Fixed plans.
2. Add a webhook endpoint for `https://<your domain>/api/billing/webhook` with the events `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`.
3. Turn on the customer portal, so that customers can change cards and cancel.
4. Fill in `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_USAGE_PLAN_PRICE_ID` and `STRIPE_FIXED_PLAN_PRICE_ID` in `deploy/production.env`, then run `npm run deploy`.

Try it with Stripe's test mode first. Usage above the Usage-Based allowance is not sent to Stripe yet and has to be invoiced by hand.

## Day-to-day commands on the server

`jostrix` is Docker Compose with the right files already selected.

| Task | Command |
| --- | --- |
| Service status | `jostrix ps` |
| Follow logs | `jostrix logs --follow api worker agent` |
| Dependency check | `curl -s http://127.0.0.1:4711/ready` |
| Customer databases | `docker ps --filter label=jostrix.managed=true` |
| Memory use | `docker stats --no-stream` |
| Scheduled jobs | `systemctl list-timers 'jostrix-*'` |

Everything lives in `/opt/jostrix`:

| Path | Contents |
| --- | --- |
| `config.env` | Copy of `deploy/production.env` |
| `secrets.env` | Generated once. **Keep a copy somewhere safe**: without `ENCRYPTION_KEY`, stored database credentials cannot be read |
| `backups/` | Nightly control-plane backups, last 14 kept |
| `backups/databases/<id>/` | Daily backups of each customer database, kept for 14 days |
| `tls/` | Certificate used by the customer databases, refreshed hourly from Caddy |

## Smoke test

Creates a project and database, uses REST and a Redis client, checks that usage was counted, rotates the credentials, and deletes everything again. It needs a confirmed account:

```bash
SMOKE_BASE_URL=https://example.com/api \
SMOKE_EMAIL=you@example.com \
SMOKE_PASSWORD='...' \
npm run smoke:e2e
```

## Usage and limits

- The worker reads each database's own counters every 30 seconds, so REST and native Redis traffic are both counted.
- Totals reset on the first of each month (UTC).
- A Free workspace that uses up its allowance is suspended until the next month or an upgrade. Its data is kept.
- `RUNTIME_HOST_CAPACITY_MB` is the memory that may be promised to databases. Creation is refused once it is used up.
- `JOSTRIX_MEMORY_LIMIT_MB` caps all of JoStrix, so it cannot starve other applications on the server.

## Recovery

**Go back to the previous version.** The previous images stay on the server. Set `JOSTRIX_VERSION` in `/opt/jostrix/release.env` to the older tag shown by `docker images 'jostrix/*'`, then run `jostrix up --detach --wait`. Database migrations are not undone.

**Restore the control-plane database.**

```bash
jostrix stop api worker
gunzip -c /opt/jostrix/backups/<file>.sql.gz | jostrix exec -T postgres psql --username jostrix jostrix
jostrix up --detach --wait
```

**Customer data** is stored in Docker volumes named `jostrix-data-<database id>` and written to disk every second. A timer backs up every running database at 04:10 UTC. Each copy is checked before it is stored, and a failure sends a notification when `NTFY_TOPIC_URL` is set. Copies of deleted databases expire after 14 days too.

```bash
/opt/jostrix/database-backup.sh list                           # saved copies
/opt/jostrix/database-backup.sh run                            # back up everything now
/opt/jostrix/database-backup.sh restore <database id> <file>   # put a copy back
journalctl -u jostrix-database-backup                          # results of past runs
```

A restore replaces all data in that database and disconnects its apps for a few seconds. It saves the current data first, and puts it back if the chosen copy does not start.

Backups stay on the same server, so also enable snapshots at your hosting provider.

## Security model

- Only the runtime agent can reach Docker. It has no public port and requires a token, but anyone who controls it controls the server.
- Customer containers run without root, with a read-only filesystem, no Linux capabilities, and fixed memory, CPU and process limits.
- Customers cannot run administrative Redis commands. Passwords are stored as hashes inside the container.
- Postgres and the queue are only reachable on a private Docker network.
