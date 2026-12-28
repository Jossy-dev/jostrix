#!/usr/bin/env bash
# Installs the newest build of the main branch from GitHub. jostrix-release.timer runs this every minute.
set -euo pipefail

root=/opt/jostrix
repository=git@github.com:Jossy-dev/jostrix.git
checkout="$root/release-github"
attempted="$root/release-github.commit"
export GIT_SSH_COMMAND="ssh -i $root/github_key -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=10 \
-o StrictHostKeyChecking=yes -o UserKnownHostsFile=$root/github_known_hosts"

latest="$(timeout 40 git ls-remote "$repository" refs/heads/release | cut -f1)"
if [ -z "$latest" ] || [ "$latest" = "$(cat "$attempted" 2>/dev/null || true)" ]; then
  exit 0
fi

[ -d "$checkout/.git" ] || git init --quiet "$checkout"
cd "$checkout"
timeout 600 git fetch --quiet --depth 1 --no-tags "$repository" "$latest"
git checkout --quiet --force --detach FETCH_HEAD
git clean -fdxq
git reflog expire --expire=now --all
git gc --quiet --prune=now

# Saved first, so that a release that fails is not installed again every minute.
echo "$latest" > "$attempted"
bash server/install.sh "$(cat version)"
