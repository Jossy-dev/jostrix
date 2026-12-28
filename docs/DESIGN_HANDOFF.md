# Design handoff

For the design agent. Structure, words and behaviour are done and tested. How it looks is yours: this document sets no colours, type, layout or motion.

Background: [audit](PRODUCT_AUDIT.md), [research](UX_RESEARCH.md), [journeys](USER_JOURNEYS.md), [test results](FUNCTIONAL_TEST_RESULTS.md).

## Product

- **What:** hosted Valkey databases that work with any Redis client, plus a REST API for places that cannot keep a connection open.
- **For:** developers who need a cache, queue or session store and do not want to run a server. They judge the product by how fast the first command works.
- **Value:** name a database, copy its URL, connect with the client you already use.
- **First value:** the first successful command.
- **Tone:** say what JoStrix does well, using only facts that are true. Plan limits and extra charges are explained on the pricing page and in the docs. Never publish text that puts the product in a bad light.

## Research in short

- People scan. Short factual text beats promotional text.
- One clear next step beats a tour.
- Never show "empty" while loading. An empty page links to the task that fills it.
- Confirm only what has serious consequences, and name the object and the effect.
- Developers distrust hidden limits. State prices and what happens at each limit.

## Pages

Dashboard code is in `apps/web/components/dashboard/pages/`. The files in `app/app/` only set a title and point to it.

### Public

| Page | Purpose | Main action | Also | Order of importance |
|---|---|---|---|---|
| `/` | Understand it in seconds | Create a free database | Read the docs, compare limits | Headline, action, code, four facts, prices, limits to know |
| `/pricing` | Choose a plan without surprises | Start free | Choose a plan, contact | Plans, limits table, questions |
| `/docs` | First command | Copy code | Contact | Three steps, then connection problems |
| `/docs/redis-compatibility` | Check that it fits | Read | Plan limits | Commands, connections, memory, durability, allowance |
| `/docs/rest-api` | Use REST | Copy request | | Request, commands, errors |
| `/security` | Decide whether to trust it | Read | Report a problem | Key facts, how data is protected, how to report a problem |
| `/contact` | Ask something | Send message | | Form |

### Account

| Page | Purpose | Main action |
|---|---|---|
| `/signup` | Create an account | Create account |
| `/verify-email` | Confirm the email; also "check your inbox" and "link expired" | Create your first database |
| `/login` | Get back in | Sign in |
| `/forgot-password`, `/reset-password` | Choose a new password | Send link, save new password |

### Dashboard

| Page | Purpose | Main action | Also |
|---|---|---|---|
| `/app` | What needs me now? | Create the first database, or the next step shown | Databases (five, problems first), allowance |
| `/app/projects` | Group databases | New project | Open one |
| `/app/projects/:id` | One project | New database | Rename, delete when empty |
| `/app/databases` | Find a database | New database | Search from ten databases |
| `/app/databases/:id` | Connect and look after one database | Copy the connection code | Run a command, usage, activity, check status, replace password, delete |
| `/app/usage` | What uses the allowance? | Choose period and database | Trends, busiest databases |
| `/app/billing` | Cost and plan | Switch plan | Manage subscription, invoices |
| `/app/api-keys` | Keys for scripts | New API key | Revoke |
| `/app/audit-logs` | Who did what | Filter | Load older events |
| `/app/settings` | You and the workspace | Save | Change password by email |
| `/app/admin` | Service administrators only | Find a workspace, database or person | Change plan, suspend, disable, answer messages |

Also: `not-found.tsx`, and two error pages (public and dashboard).

**Navigation.** Sidebar in two groups: Overview, Projects, Databases, Usage; then API keys, Billing, Audit log, Settings, Docs. Phones have four bottom tabs for the first group and a menu for everything.

## States to design

| Where | States |
|---|---|
| Every dashboard page | Loading, failed with "Try again", empty, filled, refused for this role |
| Database | Being set up, ready, not responding, failed to start, paused by allowance, suspended by support, being deleted |
| Connect block | New credentials to save now, saved, secrets hidden or shown |
| Allowance | Normal, on pace to run out, nearly used up, used up |
| Forms | Untouched, invalid field, sending, refused by the server |
| Billing | Current plan, does not fit, checkout finished, checkout cancelled, only the owner can change it |
| Header | Signed out, signed in |

## Must keep working

1. New credentials appear **once**. The block has to stand out until "I saved them". It survives a refresh in the same tab.
2. The dialogs `Dialog` and `ConfirmDialog` use the browser's own `<dialog>`: focus stays inside and Escape closes it, except while an unsaved API key is shown.
3. Deleting a database needs its name typed.
4. Copy buttons copy the real secret even while it is hidden on screen.
5. A second click on a form is ignored while the first is running.
6. Actions a role cannot use are not shown. Do not show them as disabled without a reason.
7. The text about prices, extra charges, pausing and permanent deletion stays readable next to the decision it belongs to.
8. The status is always written as text, never by colour alone.
9. Old addresses keep redirecting (`next.config`, `middleware.ts`).
10. Links styled as buttons use `buttonClasses()`. Do not put a `Button` inside a `Link`.

## Known visual problems

- `--font-sans` and `--font-mono` are used in `globals.css` but never defined, so the browser's default sans-serif is used.
- Colours such as `#0c141d`, `#081019` and `border-white/10` are typed into components in many places. There are no design tokens.
- On phones, tables scroll sideways and cut off the status, which is the most useful column.
- Every section is the same bordered card, so nothing stands out. On the database page, "Connect" should clearly come first.
- Overview and database pages leave wide empty areas on large screens.
- Primary buttons repeat: in the page header, in a banner and in a card at once.
- The plan cards on `/pricing` do not line up when a price takes two lines.
- "Read the docs" and "Create a free database" stack at different widths on phones.
- The home page has no picture of the product.
- `public/graphics/runtime-topology.svg` is no longer used on any page. It had uncommitted edits, so it was left in place.
- Logo, tab icon and sidebar name are placeholders built from one Lucide icon. There is no image for shared links.

## Accessibility to keep

All 25 pages pass axe at both sizes. Keep it that way:

- text contrast of 4.5:1, and 3:1 for large text and controls;
- visible focus, everything usable by keyboard, touch targets of about 44 px;
- one `h1` per page, headings in order, labelled fields, errors tied to their field;
- respect `prefers-reduced-motion`;
- usable at 375 px wide and at 200% zoom.

## Speed to keep

Phone LCP is 1.9–2.3 s and the home page loads 118 kB of JavaScript. Stay under 2.5 s LCP, 200 ms INP and 0.1 CLS. The animation libraries were removed on purpose. Prefer CSS, and load fonts through `next/font`.

## What is still missing

Payments have not run against Stripe, production has no Stripe settings, there are no legal pages, and invites do not exist. See [open problems](PRODUCT_AUDIT.md#open). Do not design screens that suggest otherwise.

## Run and test

Setup: [quickstart](quickstart.md). Then:

```bash
npm run dev          # http://localhost:3000
npm run typecheck
npm run lint
npm test
npm run build -w @jostrix/web
```

- `RUNTIME_HOST_PROVIDER=mock` is enough for looks. Use `docker` for databases that accept connections.
- After changing `packages/ui`, the web app picks it up directly. The API needs `npm run build -w @jostrix/config` after changes to `packages/config`.
- Without Stripe keys, plan changes apply at once in development.
- Check at least one long name, a workspace with many databases, an empty workspace, and a phone.
