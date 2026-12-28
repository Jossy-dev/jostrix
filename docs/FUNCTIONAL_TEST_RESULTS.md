# Functional test results

28 December 2026, on a production build of the web app (`next build`) and the API, worker and runtime agent from this working tree.

## Setup

| Part | Used | Real? |
|---|---|---|
| Browser | Google Chrome, 1280×800 and a 375×812 phone profile | Real browser, emulated phone |
| Databases | Valkey containers created by the runtime agent | Real |
| Control-plane database and queue | PostgreSQL and Redis, in their own scratch database and queue number | Real, isolated |
| Sign-in service | A local stand-in for Supabase, with a readable outbox for emails | **Simulated** |
| Payments | No Stripe keys, so plan changes apply at once | **Not tested for real** |
| Spam check | Cloudflare's public test keys | **Simulated** |

The hosted Supabase project was not used, so that no accounts or emails were created there.

## Browser results

All passed on their last run, after the fixes.

| Area | Checked |
|---|---|
| New customer, desktop (28 checks) and phone (29) | Home → sign-up with empty and invalid fields → inbox page → sign-in refused before confirming → email link → first database → ready without refresh → connected with a real Redis client using the shown URL → commands, quoted values, refused and incomplete commands → refresh keeps credentials → saved → replaced: old password refused, new one works, data still there → back button, page titles, no sideways scrolling |
| Returning customer (32) | Duplicate sign-up, wrong password, deep link through sign-in, plan change and back, checkout return pages, API key with limited permissions used against the API and revoked, plan limit, project create, rename and delete rules, database deletion with typed name, workspace and display name, password reset, used link, fresh link |
| Roles | Billing viewer and developer see only what they can use; the API refuses the same action made by hand; other people cannot open Service admin |
| Separation of workspaces | Another workspace's database and project are "not found" |
| Accounts | Disabled account, expired session renewed, signed out in another tab, dashboard closed after logging out |
| Failures | API down on six pages, retry, offline while submitting, slow connection, sign-in service down, three clicks at once, five simultaneous sign-ups with the same name |
| Database states | Over the allowance, suspended by support, not responding and repaired, failed to start and retried |
| Service admin | Lists, search, confirmation before disabling, contact message received |
| Much data | 60 databases in 12 projects, long names, 300 events |
| Every page, both sizes (50) | One main heading, own title, no sideways scrolling, no console errors, no accessibility violations found by axe (WCAG 2.1 A and AA, best practices) |

The project's own `npm run smoke:e2e` also passed against this setup.

## Problems found by testing, then fixed

1. Two simultaneous sign-ups with the same first name: one failed.
2. Three fast clicks created three API keys.
3. "Failed to fetch" and "Request failed" shown to customers.
4. Developers were offered "New project", which the API then refused.
5. Docs and database pages scrolled sideways on phones.
6. Very long pages with many databases.
7. Header not updated after confirming an email.
8. Low contrast in table headings and danger buttons; missing tab icon.

## Automated tests

| Workspace | Before | Now |
|---|---|---|
| control-api | 50 | 71 |
| web | 43 | 48 |
| config | 23 | 23 |
| control-worker | 10 | 10 |
| runtime | 10, 7 skipped | 10, 7 skipped (need `RUNTIME_DOCKER_TESTS=1`) |

Types and lint pass in every workspace.

## Performance

Lighthouse, one run per page on a laptop that was also doing other work. Treat differences of a few points as noise. Scores are performance / accessibility / best practices / SEO. CLS was 0 on every page, before and after.

| Phone | Before | LCP | Blocking | Now | LCP | Blocking |
|---|---|---|---|---|---|---|
| `/` | 89/95/96/100 | 2.9 s | 290 ms | 99/100/96/100 | 2.1 s | 50 ms |
| `/pricing` | 94/95/96/100 | 2.6 s | 190 ms | 99/100/96/100 | 2.0 s | 30 ms |
| `/docs` | 86/100/96/100 | 2.2 s | 500 ms | 99/100/96/100 | 2.0 s | 30 ms |
| `/signup` | 98/100/96/100 | 2.3 s | 50 ms | 99/100/96/100 | 2.2 s | 30 ms |
| `/login` | 89/100/96/100 | 2.5 s | 340 ms | 99/100/96/100 | 2.2 s | 30 ms |
| `/security` | 99/98/96/100 | 2.1 s | 60 ms | 99/100/96/100 | 1.9 s | 40 ms |
| `/contact` | 99/98/96/100 | 2.3 s | 50 ms | 99/100/96/100 | 2.3 s | 20 ms |

On desktop, `/` and `/docs` score 100 for performance with an LCP of 0.5 s. The 96 for best practices came from the missing tab icon, added after this run.

| JavaScript on first load | Before | Now |
|---|---|---|
| `/` | 192 kB | 118 kB |
| `/pricing` | 191 kB | 118 kB |
| `/app` | 311 kB | 145 kB |
| `/app/databases/[id]` | 299 kB | 149 kB |
| `/app/usage` | 298 kB | 238 kB |
| `/docs` (was only links) | 106 kB | 129 kB |

**Interaction delay (INP)**, from scripted clicks and typing with the processor slowed four times: the slowest was 72 ms (changing the period on Usage with 60 databases). The target is 200 ms. This is a laboratory figure; real visitors were not measured.

## Not tested

- Stripe, real Supabase emails, and the production server.
- Safari, Firefox, real phones, and screen readers. Keyboard use was checked only for dialogs.
- Many customers at the same time.
