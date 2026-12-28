#!/usr/bin/env bash
# Compiles JoStrix on this computer and installs it on the server in deploy/production.env.
# Safe to run again: every run updates the same installation and keeps its data and secrets.
set -euo pipefail

cd "$(dirname "$0")/.."
config=deploy/production.env

fail() { echo "error: $*" >&2; exit 1; }
step() { printf '\n==> %s\n' "$*"; }

[ -f "$config" ] || fail "$config is missing. Copy deploy/production.env.example and fill it in."
set -a
# shellcheck source=/dev/null
. "$config"
set +a

for name in DEPLOY_HOST DOMAIN ADMIN_EMAILS SUPABASE_URL SUPABASE_PUBLISHABLE_KEY RUNTIME_IMAGE; do
  [ -n "${!name:-}" ] || fail "$name is not set in $config."
done
[ "${TURNSTILE_SITE_KEY:+set}" = "${TURNSTILE_SECRET_KEY:+set}" ] ||
  fail "Set both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY in $config, or neither."
docker info >/dev/null 2>&1 || fail "Docker is not running on this computer."

ssh_options=(-o BatchMode=yes -o ControlMaster=auto -o "ControlPath=$HOME/.ssh/jostrix-%C" -o ControlPersist=60)
if [ -n "${DEPLOY_SSH_KEY:-}" ]; then
  ssh_options+=(-o IdentitiesOnly=yes -i "${DEPLOY_SSH_KEY/#\~/$HOME}")
fi
remote() { ssh "${ssh_options[@]}" "$DEPLOY_HOST" "$@"; }

version="$(date -u +%Y%m%d%H%M%S)-$(git rev-parse --short HEAD)"

step "Checking the server"
remote 'command -v rsync >/dev/null || { apt-get update -qq && apt-get install -y -qq rsync; }
  install -d -m 0700 /opt/jostrix /opt/jostrix/release'

step "Compiling version $version"
artifacts="$(mktemp -d)"
trap 'rm -rf "$artifacts"' EXIT
docker buildx build --file deploy/Dockerfile --target artifacts --output "type=local,dest=$artifacts/build" .
cp -R deploy/compose.yml deploy/server deploy/systemd "$artifacts/"
install -m 0600 "$config" "$artifacts/production.env"

step "Sending the changed files to the server"
rsync -rlptz --delete --exclude '.DS_Store' --rsh "ssh ${ssh_options[*]}" \
  "$artifacts/" "$DEPLOY_HOST:/opt/jostrix/release/"

step "Installing on the server"
remote "bash /opt/jostrix/release/server/install.sh $version"

step "Checking the public address"
for path in /login /api/ready; do
  curl --fail --silent --show-error --output /dev/null --retry 5 --retry-all-errors --max-time 20 \
    "https://$DOMAIN$path" || fail "https://$DOMAIN$path did not answer correctly."
  echo "https://$DOMAIN$path is up"
done

printf '\nJoStrix %s is live at https://%s\n' "$version" "$DOMAIN"
