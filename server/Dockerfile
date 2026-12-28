# syntax=docker/dockerfile:1
# Runs on the server, with the compiled files from deploy/Dockerfile as its context.
# Targets: "services" (API, worker, migrations), "agent" (services + Docker CLI) and "web".

FROM node:20-alpine AS base
WORKDIR /repo
ENV NODE_ENV=production NPM_CONFIG_UPDATE_NOTIFIER=false

FROM base AS services
RUN apk add --no-cache openssl
# Dependencies are only installed again when a package file or the database schema changes.
COPY services ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci --omit=dev --no-audit --no-fund \
    --workspace @jostrix/control-api \
    --workspace @jostrix/control-worker \
    --workspace @jostrix/runtime-agent \
    --workspace @jostrix/db \
  && npx prisma generate --schema packages/db/prisma/schema.prisma
COPY services-dist ./
USER node

FROM services AS agent
USER root
RUN apk add --no-cache docker-cli
USER node

FROM base AS web
ENV HOSTNAME=0.0.0.0 PORT=3000
COPY --chown=node:node web ./
USER node
CMD ["node", "apps/web/server.js"]
