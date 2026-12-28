# JoStrix redesign checklist

28 December 2026 · Local implementation. See [system](DESIGN_SYSTEM.md), [research](DESIGN_RESEARCH.md) and [test evidence](VISUAL_TEST_RESULTS.md).

R reviewed · D redesigned · L light rendered · N dark rendered · M narrow rendered · I interactions sampled · V fully verified · B blocked. I describes only the checks in the evidence file. L/N/M indicate the main rendered state. Signed-in screens used fixture data. No row claims all permutations verified.

| Page | Progress | Changes and limits |
|---|---|---|
| / | R D L N M I | Animated stack, actual plan allowance, client examples, limits, signup |
| /pricing | R D L N M I | Aligned amounts, plan facts, responsive comparison and expandable answers |
| /docs | R D L N M I | Reading column, sticky section navigation, code controls |
| /docs/redis-compatibility | R D L N M | Section rules and inline code |
| /docs/rest-api | R D L N M | Request and response formatting, wrapping |
| /security | R D L N M | Separate protection and unavailable-feature lists |
| /contact | R D L N M | Split title and form, narrow verification widget. No message sent |
| /signup | R D L N M I | Account shell, labels, password visibility and validation |
| /login | R D L N M I | Redirect retained, sign-in form and recovery link |
| /forgot-password | R D L N M I | Email validation and return link |
| /reset-password | R D L N M | Missing-link fallback only |
| /verify-email | R D L N M | Resend state only |
| /app | R D L N M | First-use form, issue-first table and allowance, both empty and populated |
| /app/projects | R D L N M | Responsive list and new-project action |
| /app/projects/:id | R D L N M | Back link, contextual actions and database records |
| /app/databases | R D L N M I | Search, long names, status labels, create dialog |
| /app/databases/:id | R D L N M | Connection and command tools side by side on wide screens, management lower down |
| /app/usage | R D L N M I | Chart palette, period control, allowance bars and busiest list |
| /app/billing | R D L N M I | Current plan, allowance and cost hierarchy, confirmation |
| /app/api-keys | R D L N M | Scope list, secret block and revoke action |
| /app/audit-logs | R D L N M | Filters above event records |
| /app/settings | R D L N M | Personal and workspace columns |
| /app/admin | R D L N M | Usage figures, capacity, search and account controls |
| Unknown URL | R D L N M | Error code, home and docs actions |
| Public and workspace runtime errors | R D B | Recovery buttons and error surfaces styled. No induced runtime crash |

## Shared components

| Components | Progress |
|---|---|
| Brand, site header, mobile disclosure, skip link, footer, theme switch | R D L N M I |
| Public shell, auth shell, auth card, field, password control, input and validation | R D L N M I |
| Engine, pause, quickstart, snippets, copy and code panels | R D L N M I |
| Pricing facts, comparison, FAQ, docs navigation, sections and inline code | R D L N M I |
| Dashboard shell, sidebar, account section, tabs, mobile drawer, page header | R D L N M |
| Cards, buttons, badges, records, search and native dialogs | R D L N M I |
| Create database, name form, connect, command panel and credential details | R D L N M |
| Trend chart, usage table, allowance and progress bars | R D L N M I |
| Audit table, admin tables, messages, selects, scopes, empty and denied states | R D |
| Alerts, confirmations, toasts, tooltips, skeletons and retry states | R D |
| Contact verification widget | R D L N M |
| Token exchanges, role gates, stored credentials and API requests | R · preserved |

No legal copy, invitations, language switcher or live checkout was added. See the [audit](PRODUCT_AUDIT.md) for product limitations.
