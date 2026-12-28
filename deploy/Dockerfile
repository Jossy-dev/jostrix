# syntax=docker/dockerfile:1
# Compiles everything on the computer that deploys, which needs far more memory than a small
# server has. Only the compiled files are sent; deploy/server/Dockerfile turns them into images.

FROM node:20-alpine AS build
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1 NPM_CONFIG_UPDATE_NOTIFIER=false
RUN apk add --no-cache openssl
COPY --parents package.json package-lock.json packages/*/package.json apps/*/package.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build:control-api \
  && npm run build:control-worker \
  && npm run build:runtime-agent \
  && npm run build --workspace @jostrix/ui
RUN CONTROL_API_URL=http://api:4000 npm run build --workspace @jostrix/web

FROM scratch AS artifacts
COPY --from=build --parents \
  /repo/./package.json /repo/./package-lock.json \
  /repo/./packages/*/package.json /repo/./apps/*/package.json \
  /repo/./packages/db/prisma \
  /services/
COPY --from=build --parents \
  /repo/./packages/*/dist /repo/./apps/control-*/dist /repo/./apps/runtime-agent/dist \
  /services-dist/
COPY --from=build /repo/apps/web/.next/standalone /web
COPY --from=build /repo/apps/web/.next/static /web/apps/web/.next/static
COPY --from=build /repo/apps/web/public /web/apps/web/public
