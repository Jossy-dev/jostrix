# API Reference Notes

## Auth

- `POST /auth/signup`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/verify-email`
- `POST /auth/resend-verification`
- `POST /auth/forgot-password`
- `POST /auth/recovery-session` turns the one-time `tokenHash` of a reset link into a session, once
- `POST /auth/reset-password` takes that session and the new password; `401` means the link has expired
- `GET /me`
- `PATCH /me` changes the display name. Browser sessions only.
- `PATCH /workspace` renames the workspace (owner or admin)

A disabled account gets `423` from every route that needs an account.

## Projects

- `GET /projects`
- `POST /projects`
- `PATCH /projects/:id` renames a project
- `DELETE /projects/:id` deletes a project without databases. `409` while it has one, or had one this month: its usage still counts.

## Databases

- `GET /databases`
- `POST /databases`
- `GET /databases/:id`
- `DELETE /databases/:id`
- `POST /databases/:id/retry` tries again to create a database that never started
- `POST /databases/:id/rotate-credentials`
- `POST /databases/:id/health-check`
- `GET /databases/:id/usage`

## Usage

- `GET /usage`: plan limits for this month, totals, trend points, and a breakdown per database
  - `range`: `24h`, `7d` (default), `30d`, or `90d`
  - `projectId`, `databaseId`: narrow the trends and the breakdown. Plan limits always cover the workspace.

## Audit log

- `GET /audit-logs`: newest first
  - `targetType`: `database`, `project`, `apikey`, `organization`, or `user`
  - `databaseId`: events of one database
  - `limit` (up to 100) and `cursor` (the previous response's `nextCursor`)

## API keys

- `GET /api-keys`
- `POST /api-keys`
- `DELETE /api-keys/:id`

## Billing

- `GET /billing/plans`
- `GET /billing/summary`
- `POST /billing/checkout` with `planKey` returns `{ mode, checkoutUrl }`. `409` when the workspace is already on that plan or its databases do not fit it.
  - `applied`: the plan changed, `checkoutUrl` is `null`
  - `stripe`: open `checkoutUrl` to pay or change the subscription
  - `contact`: the plan is arranged by hand
- `POST /billing/portal` returns the `url` where a paying customer manages cards, invoices and cancellation
- `POST /billing/webhook` receives Stripe events. Requests without a valid signature are refused.

## Contact form

- `GET /contact`
- `POST /contact`

## REST proxy

- `POST /rest/:databaseId/:command`

## System

- `GET /health`
- `GET /ready`

Use Swagger at `/docs` while the API server is running for the generated OpenAPI view.
