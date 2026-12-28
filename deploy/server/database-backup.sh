#!/usr/bin/env bash
# Saves and restores customer databases.
#   database-backup.sh run [database id]            back up every database, or only one
#   database-backup.sh list [database id]           show the saved copies
#   database-backup.sh restore <database id> <file> put a saved copy back
set -euo pipefail
umask 077

root=/opt/jostrix
directory="$root/backups/databases"
keep_days=14

fail() { echo "error: $*" >&2; exit 1; }
usage() { sed -n '2,5s/^# \{0,1\}//p' "$0" >&2; exit 2; }
container() { echo "jostrix-db-$1"; }

databases() {
  docker ps --all --filter label=jostrix.managed=true "$@" --format '{{.Label "jostrix.database_id"}}'
}

# The agent derives this password, so it is asked rather than stored anywhere.
agent_password() {
  jostrix exec -T agent node --input-type=module -e '
    const { deriveAgentPassword } = await import("@jostrix/runtime");
    console.log(deriveAgentPassword(process.env.RUNTIME_ADMIN_SECRET, process.argv[1]));
  ' "$1" < /dev/null
}

save() {
  local id="$1" file password
  file="$directory/$id/$(date -u +%Y%m%dT%H%M%SZ).rdb.gz"
  install -d -m 0700 "$directory/$id"
  password="$(agent_password "$id")" || return 1
  # The copy is checked inside the container first, so a damaged file is never kept.
  REDISCLI_AUTH="$password" timeout 900 docker exec --env REDISCLI_AUTH "$(container "$id")" sh -c '
    trap "rm -f /data/backup.rdb" EXIT
    valkey-cli --user jostrix-agent --no-auth-warning --rdb /data/backup.rdb > /dev/null 2>&1 &&
      valkey-check-rdb /data/backup.rdb > /dev/null && gzip -c /data/backup.rdb
  ' < /dev/null > "$file.partial" && gzip -t "$file.partial" && mv "$file.partial" "$file" ||
    { rm -f "$file.partial"; return 1; }
  echo "$file"
}

# Copies of deleted databases expire too. A database that still exists always keeps its newest copy.
remove_expired() {
  local folder id newest
  for folder in "$directory"/*/; do
    [ -d "$folder" ] || continue
    id="$(basename "$folder")"
    newest=
    if databases | grep -qxF "$id"; then
      newest="$(find "$folder" -name '*.rdb.gz' | sort | tail -n 1)"
    fi
    find "$folder" -type f -mmin +$((keep_days * 1440 + 60)) ! -path "${newest:-none}" -exec rm -f {} +
    rmdir "$folder" 2> /dev/null || true
  done
}

alert() {
  local topic
  topic="$(sed -n 's/^NTFY_TOPIC_URL=//p' "$root/config.env" | tr -d "\"'")"
  [ -z "$topic" ] || curl --silent --output /dev/null --max-time 15 --data 'A JoStrix database backup failed.' "$topic" || true
}

run() {
  local id saved=0 failed=0
  for id in ${1:-$(databases --filter status=running)}; do
    if save "$id"; then saved=$((saved + 1)); else failed=$((failed + 1)); echo "error: $id was not backed up" >&2; fi
  done
  remove_expired
  echo "$saved saved, $failed failed"
  if [ "$failed" -gt 0 ]; then alert; return 1; fi
}

wait_until_ready() {
  local id="$1" password attempt
  password="$(agent_password "$id")" || return 1
  for attempt in $(seq 1 60); do
    if [ "$(REDISCLI_AUTH="$password" docker exec --env REDISCLI_AUTH "$(container "$id")" \
      valkey-cli --user jostrix-agent --no-auth-warning ping 2> /dev/null < /dev/null)" = PONG ]; then
      return 0
    fi
    sleep 1
  done
  return 1
}

# Runs a script as the database's own user, with only its data folder and no network.
in_volume() {
  local id="$1" image
  image="$(docker inspect --format '{{.Config.Image}}' "$(container "$id")")"
  docker run --rm --interactive --network none --user valkey:valkey --workdir /data \
    --volume "jostrix-data-$id:/data" --entrypoint sh "$image" -euc "umask 077; $2"
}

restore() {
  local id="$1" file="$2"
  databases | grep -qxF "$id" || fail "There is no database $id. Create a new one and restore into that."
  gzip -t "$file" || fail "$file is not a complete backup."

  echo "Saving the current data first"
  save "$id" || echo "The current data could not be saved. Continuing with the restore." >&2

  # Prepared next to the live data, so that a bad file is found before anything stops.
  gunzip -c "$file" | in_volume "$id" '
    rm -rf restore && mkdir restore
    cat > restore/appendonly.aof.1.base.rdb
    valkey-check-rdb restore/appendonly.aof.1.base.rdb > /dev/null
    echo "file appendonly.aof.1.base.rdb seq 1 type b" > restore/appendonly.aof.manifest
  ' || { in_volume "$id" 'rm -rf restore' < /dev/null; fail "The backup could not be read. The database was not changed."; }

  docker stop "$(container "$id")" > /dev/null
  in_volume "$id" 'rm -rf previous; [ ! -d appendonlydir ] || mv appendonlydir previous; mv restore appendonlydir' < /dev/null
  docker start "$(container "$id")" > /dev/null

  if wait_until_ready "$id"; then
    in_volume "$id" 'rm -rf previous' < /dev/null
    echo "Restored $id from $(basename "$file")"
    return 0
  fi
  docker stop "$(container "$id")" > /dev/null
  in_volume "$id" '[ ! -d previous ] || { rm -rf appendonlydir; mv previous appendonlydir; }' < /dev/null
  docker start "$(container "$id")" > /dev/null
  fail "The database did not start with this backup, so its previous data was put back."
}

install -d -m 0700 "$directory"
command="${1:-}"
if [ "$command" = list ]; then
  find "$directory/${2:-}" -name '*.rdb.gz' | sort
  exit
fi

exec 9> "$directory/.lock"
flock --nonblock 9 || fail "Another backup or restore is running."
case "$command" in
  run) run "${2:-}" ;;
  restore) [ $# = 3 ] || usage; restore "$2" "$3" ;;
  *) usage ;;
esac
