#!/usr/bin/env bash
# Runs on the server as root. Called with the version to install by deploy/deploy.sh and pull-release.sh.
set -euo pipefail

version="${1:?usage: install.sh <version>}"
root=/opt/jostrix
release="$(cd "$(dirname "$0")/.." && pwd)"
export DEBIAN_FRONTEND=noninteractive
# Report services that would need a restart instead of restarting the server's other apps.
export NEEDRESTART_MODE=l

step() { printf -- '--- %s\n' "$*"; }
fail() { echo "error: $*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || fail "This script must run as root."

# An installation from GitHub and one from a computer must not run at the same time.
exec 9>/run/lock/jostrix-install.lock
flock --timeout 1200 9 || fail "Another installation is still running."

install_packages() {
  local missing=()
  command -v docker >/dev/null || missing+=(docker.io)
  docker compose version >/dev/null 2>&1 || missing+=(docker-compose-v2)
  docker buildx version >/dev/null 2>&1 || missing+=(docker-buildx)
  command -v caddy >/dev/null || missing+=(caddy)
  command -v openssl >/dev/null || missing+=(openssl)
  [ ${#missing[@]} -gt 0 ] || return 0

  step "Installing ${missing[*]}"
  if [ ! -e /etc/docker/daemon.json ]; then
    install -d /etc/docker
    printf '{\n  "live-restore": true,\n  "log-driver": "json-file",\n  "log-opts": { "max-size": "10m", "max-file": "3" }\n}\n' \
      > /etc/docker/daemon.json
  fi
  apt-get update -qq
  apt-get install -y -qq --no-install-recommends "${missing[@]}"
  systemctl enable --now docker
}

write_configuration() {
  step "Writing configuration"
  # Releases from GitHub contain no settings, so the ones already on the server stay in place.
  if [ -f "$release/production.env" ]; then
    install -m 0600 "$release/production.env" "$root/config.env"
  fi
  [ -f "$root/config.env" ] || fail "This server has no settings yet. Run npm run deploy once first."
  install -m 0644 "$release/compose.yml" "$root/compose.yml"
  install -m 0755 "$release/server/sync-certificate.sh" "$release/server/backup.sh" \
    "$release/server/database-backup.sh" "$release/server/pull-release.sh" \
    "$release/server/supabase-awake.sh" "$root/"
  install -m 0644 "$release/server/github_known_hosts" "$root/github_known_hosts"
  install -m 0755 "$release/server/jostrix" /usr/local/bin/jostrix

  # Generated once. Losing this file makes the stored database credentials unreadable.
  if [ ! -f "$root/secrets.env" ]; then
    (
      umask 077
      for name in POSTGRES_PASSWORD QUEUE_PASSWORD COOKIE_SECRET ENCRYPTION_KEY \
        RUNTIME_AGENT_TOKEN RUNTIME_ADMIN_SECRET; do
        printf '%s=%s\n' "$name" "$(openssl rand -hex 32)"
      done > "$root/secrets.env.new"
    )
    mv "$root/secrets.env.new" "$root/secrets.env"
  fi

  set -a
  # shellcheck source=/dev/null
  . "$root/config.env"
  set +a

  previous_version="$(sed -n 's/^JOSTRIX_VERSION=//p' "$root/release.env" 2>/dev/null || true)"
  cat > "$root/release.env" <<ENV
JOSTRIX_VERSION=$version
DOCKER_GID=$(stat -c %g /var/run/docker.sock)
RUNTIME_HOST_NAME=$(hostname)
ENV

  install -m 0644 "$release"/systemd/* /etc/systemd/system/
  sed -i "s/__MEMORY_LIMIT_MB__/${JOSTRIX_MEMORY_LIMIT_MB:-1200}/" /etc/systemd/system/jostrix.slice
  systemctl daemon-reload
}

configure_caddy() {
  step "Configuring HTTPS for $DOMAIN"
  local site=/etc/caddy/conf.d/jostrix.caddy
  local before
  before="$(mktemp)"
  install -d /etc/caddy/conf.d
  [ ! -f "$site" ] || cp -p "$site" "$before"

  grep -q '^import conf.d/\*.caddy' /etc/caddy/Caddyfile || printf '\nimport conf.d/*.caddy\n' >> /etc/caddy/Caddyfile
  sed "s/__DOMAIN__/$DOMAIN/g" "$release/server/jostrix.caddy" > "$site"
  chmod 0644 "$site"

  if cmp -s "$site" "$before" || (caddy adapt --config /etc/caddy/Caddyfile >/dev/null && systemctl reload caddy); then
    rm -f "$before"
    return 0
  fi

  # Never leave the server's other sites with a configuration that Caddy rejects.
  if [ -s "$before" ]; then cp -p "$before" "$site"; else rm -f "$site"; fi
  rm -f "$before"
  systemctl reload caddy || true
  fail "Caddy rejected the configuration, so the previous one was restored."
}

wait_for_certificate() {
  step "Waiting for the certificate"
  local attempt
  for attempt in $(seq 1 60); do
    if "$root/sync-certificate.sh" --no-reload 2>/dev/null; then
      return 0
    fi
    sleep 3
  done
  fail "No certificate for $DOMAIN after 3 minutes. Check that $DOMAIN and www.$DOMAIN point at this server."
}

start_services() {
  step "Building images"
  local target
  for target in services agent web; do
    docker buildx build --quiet --load --file "$release/server/Dockerfile" --target "$target" \
      --tag "jostrix/$target:$version" "$release/build"
  done
  docker image inspect "$RUNTIME_IMAGE" >/dev/null 2>&1 || docker pull --quiet "$RUNTIME_IMAGE"

  if [ -n "$previous_version" ]; then
    step "Backing up the database"
    "$root/backup.sh"
  fi

  step "Applying database migrations"
  jostrix run --rm migrate

  step "Starting services"
  if ! jostrix up --detach --wait --wait-timeout 180 --remove-orphans; then
    jostrix ps --all
    jostrix logs --tail 40
    fail "Some services did not start. Their recent logs are above."
  fi
  curl --fail --silent --output /dev/null --retry 10 --retry-delay 2 --retry-all-errors \
    "http://127.0.0.1:4711/ready" || fail "The API is running but not ready. See: jostrix logs api"

  systemctl enable --now --quiet jostrix-backup.timer jostrix-database-backup.timer \
    jostrix-certificate.timer jostrix-release.timer jostrix-supabase-awake.timer
}

remove_old_images() {
  docker images --format '{{.Repository}}:{{.Tag}}' 'jostrix/*' |
    grep -v -e ":$version\$" -e ":${previous_version:-$version}\$" |
    xargs -r docker rmi >/dev/null || true
  docker builder prune --force --filter until=336h >/dev/null
}

install_packages
write_configuration
configure_caddy
wait_for_certificate
start_services
remove_old_images
step "Version $version is running"
