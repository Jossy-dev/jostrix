#!/usr/bin/env bash
# Copies the certificate that Caddy keeps renewed to where the customer databases read it.
set -euo pipefail

root=/opt/jostrix
domain="$(sed -n 's/^DOMAIN=//p' "$root/config.env")"
certificate="$(find /var/lib/caddy -path "*/certificates/*/$domain/$domain.crt" -printf '%T@ %p\n' |
  sort -rn | head -n 1 | cut -d ' ' -f 2-)"

if [ -z "$certificate" ]; then
  echo "Caddy has no certificate for $domain yet." >&2
  exit 1
fi

if cmp -s "$certificate" "$root/tls/tls.crt"; then
  exit 0
fi

# 999 is the valkey user inside the database image. /opt/jostrix itself is closed to other users.
install -d -m 0755 "$root/tls"
install -m 0400 -o 999 -g 1000 "${certificate%.crt}.key" "$root/tls/tls.key.new"
install -m 0444 -o 999 -g 1000 "$certificate" "$root/tls/tls.crt.new"
mv "$root/tls/tls.key.new" "$root/tls/tls.key"
mv "$root/tls/tls.crt.new" "$root/tls/tls.crt"

if [ "${1:-}" != --no-reload ]; then
  jostrix exec -T agent node -e '
    fetch("http://127.0.0.1:4300/v1/certificates/reload", {
      method: "POST",
      headers: { "x-runtime-agent-token": process.env.RUNTIME_AGENT_TOKEN },
    }).then(async (response) => {
      console.log(await response.text());
      process.exit(response.ok ? 0 : 1);
    });
  '
fi
