#!/usr/bin/env bash
# Saves the control-plane database and keeps the last 14 copies.
# Restore with: gunzip -c <file> | jostrix exec -T postgres psql --username jostrix jostrix
set -euo pipefail
umask 077

directory=/opt/jostrix/backups
file="$directory/jostrix-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
install -d -m 0700 "$directory"

trap 'rm -f "$file.partial"' EXIT
jostrix exec -T postgres pg_dump --username jostrix --clean --if-exists jostrix | gzip > "$file.partial"
mv "$file.partial" "$file"

find "$directory" -name 'jostrix-*.sql.gz' | sort -r | tail -n +15 | xargs -r rm --
