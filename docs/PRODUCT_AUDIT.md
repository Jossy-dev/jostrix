# Product audit

Audit and fixes of 28 December 2026, on the working tree of `feat/production-ready`. Nothing is committed or deployed.

Related: [UX research](UX_RESEARCH.md), [journeys](USER_JOURNEYS.md), [test results](FUNCTIONAL_TEST_RESULTS.md), [design handoff](DESIGN_HANDOFF.md).

**How to read this.** P0 blocks customers or loses data, P1 breaks or misleads an important journey, P2 slows people down, P3 is polish. "Verified" means seen working in a real browser or against a real database, not only in code.

## Open

| # | Level | Problem | Why it is open |
|---|---|---|---|
| O1 | P1 | Paid plans cannot be bought in production: no Stripe settings in `deploy/production.env` | Needs your Stripe account. Steps are in the [runbook](production-runbook.md#payments). Until then customers see "Contact us" and an administrator changes the plan |
| O2 | P1 | The pricing page promises charges above the Usage-Based allowance, but nothing sends that usage to Stripe | A billing decision. Until it is built, that extra usage is free or invoiced by hand |
| O3 | P1 | Checkout, subscription changes and cancellation have never run against Stripe | Needs Stripe test keys. Covered by automated tests with a stand-in |
| O4 | P2 | Backups are stored on the same server | Customer databases are now backed up daily, with a tested restore. A second location is the next step |
| O5 | P2 | No terms of service or privacy policy | Legal text that has to come from you. Needed before charging people |
| O6 | P2 | No team invites, although roles exist and are enforced | A new feature. The empty Team page was removed |
| O7 | P2 | Customers cannot close their account or change their email themselves | Settings points to the contact form |
| O8 | P3 | No two-factor sign-in and no IP allowlist | The database has unused tables for the allowlist |
| O9 | P3 | `STRIPE_FREE_PLAN_PRICE_ID` is accepted but never used | Harmless |

## Fixed and verified

### Broken or risky

| Level | Problem | Fix |
|---|---|---|
| P0 | Paying in Stripe did not change the plan | Signed webhook that updates the plan. Verified by tests only, see O3 |
| P1 | A sign-up failed when another person with the same first name signed up at the same moment | A workspace address collision is now retried. Five simultaneous sign-ups succeed |
| P1 | Moving to a smaller plan was allowed even if the databases did not fit | Refused, with the reason |
| P1 | A second checkout could start a second subscription | Existing subscribers go to their existing subscription |
| P1 | One click replaced a database password, cutting off live apps | Asks first and says what stops working |
| P1 | A database that failed to start was a dead end | "Try again" button |
| P1 | Fast repeated clicks sent several requests, creating several API keys | Only the first click counts |
| P1 | New credentials were lost on refresh | Kept in that browser tab until "I saved them" or log out |
| P1 | Error pages showed internal error messages | Plain message and a way on |
| P1 | A disabled person was offered a new confirmation email | Told that the account is disabled |
| P2 | Lost connection showed "Failed to fetch" | "We could not reach JoStrix. Check your connection and try again." |
| P2 | Commands with quoted values were split wrongly | Quotes work as in `redis-cli` |
| P2 | Service admin could suspend or disable without asking | Asks first |

### Confusing or missing

| Level | Problem | Fix |
|---|---|---|
| P1 | `/pricing` repeated the home page and hid overage prices | A real pricing page with every limit, every extra price and what happens at a limit |
| P1 | `/docs` was a page of links | A quickstart, a compatibility and limits page, and a REST reference |
| P1 | Unverifiable claims ("< 30s", Argon2 and others) | Removed. Every remaining claim was checked against the code |
| P1 | Creating a database took three steps, with region and engine questions that had one answer | One name |
| P2 | Team, Settings, About and Compare pages with nothing useful | Settings now works. The others are gone and their addresses redirect |
| P2 | Dashboard pages existed at two addresses | One address each, the old ones redirect |
| P2 | Projects could not be renamed or deleted | Both possible. A project used this month is kept until the month is over, so the allowance cannot be reset |
| P2 | Zeros and "nothing here" shown while loading | Separate loading, empty and error states on every page |
| P2 | Billing offered the current plan again, and Enterprise for $0.00 | Current plan is marked, Enterprise links to contact |
| P2 | API keys were created without permissions being shown, and one was created unasked | You choose permissions and see when a key was last used |
| P2 | Pages opened scrolled down, every tab had the same title, no 404 page | Fixed |
| P2 | Long lists: 60 databases made Overview 7,047 px tall on a phone | Overview shows five, problems first. Databases has a search, Usage shows ten and then all |
| P2 | Docs and database pages scrolled sideways on phones | Fixed |
| P3 | Signed-out header after confirming an email, missing tab icon, low text contrast | Fixed |

## What was removed, and why

| Removed | Class | Reason |
|---|---|---|
| `/compare`, `/about`, `/app/team`, `/app/docs` | Remove | No information a customer could use |
| Home page scroll scenes, loading screen, runtime diagram, repeated calls to action | Remove | Decoration or claims without evidence |
| Descriptions under most headings, cards and fields | Remove | Repeated the heading |
| Region, engine and plan questions when creating a database | Remove | One possible answer |
| Workspace name at sign-up | Reposition | Has a default, can be changed in Settings |
| Host, port and other connection fields; list of commands; chart data as a table | Progressive disclosure | Needed by few people. Opens by keyboard and touch |
| "Recent activity" on the Usage page | Remove | Same content as the audit log, which can now be filtered by database |
| Duplicate connection strings on the database page | Merge | One tabbed block |
| Sentences about consequences of paying, deleting, replacing and losing data | Keep | People need them to decide |

## Environment differences

| Setting | Development | Production | Effect on a new customer |
|---|---|---|---|
| Plan changes without Stripe | Applied at once, for testing | "Contact us" | See O1 |
| `RUNTIME_HOST_PROVIDER` | May be `mock`: databases only look real | `mock` is refused at start | None. These tests used real Valkey containers |
| Connection address | `redis://` | `rediss://`, TLS required | Docs describe production |
| Contact form | Cloudflare test keys | Real keys, set | None |
| Cookies | Plain | `Secure` | None |
| Emails | Supabase | Supabase | Delivery and wording live in the Supabase project and were not tested here |
