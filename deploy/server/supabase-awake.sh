#!/usr/bin/env bash
# Keeps the Supabase project active. Supabase pauses free projects that get too few database requests
# in a week, and nobody can sign in while it is paused. Run by jostrix-supabase-awake.timer.
set -euo pipefail

# shellcheck source=/dev/null
. /opt/jostrix/config.env

# Listing the storage buckets is the smallest request that runs a database query. Health checks do not.
# The list is empty, because the publishable key may not see any.
response="$(curl --fail --silent --show-error --max-time 30 --retry 3 --retry-delay 20 --retry-all-errors \
  --header "apikey: $SUPABASE_PUBLISHABLE_KEY" "$SUPABASE_URL/storage/v1/bucket")"

if [[ "$response" != \[* ]]; then
  echo "error: Supabase did not run the query. Check whether the project is paused." >&2
  exit 1
fi
echo "Supabase answered a database query"
