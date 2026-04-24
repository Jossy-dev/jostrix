# API Reference Notes

## Auth

- `POST /auth/signup`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/verify-email`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /me`

## Projects

- `GET /projects`
- `POST /projects`

## Databases

- `GET /databases`
- `POST /databases`
- `GET /databases/:id`
- `DELETE /databases/:id`
- `POST /databases/:id/rotate-credentials`
- `POST /databases/:id/health-check`
- `GET /databases/:id/usage`

## API keys

- `GET /api-keys`
- `POST /api-keys`
- `DELETE /api-keys/:id`

## Billing

- `GET /billing/plans`
- `GET /billing/summary`
- `POST /billing/checkout`

## REST proxy

- `POST /rest/:databaseId/:command`

## System

- `GET /health`
- `GET /ready`

Use Swagger at `/docs` while the API server is running for the generated OpenAPI view.
