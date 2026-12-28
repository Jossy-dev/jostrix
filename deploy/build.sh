#!/usr/bin/env bash
# Compiles JoStrix with Docker and collects everything the server needs in one folder.
set -euo pipefail

output="$(mkdir -p "${1:?usage: build.sh <output folder>}" && cd "$1" && pwd)"
cd "$(dirname "$0")/.."

docker buildx build --file deploy/Dockerfile --target artifacts --output "type=local,dest=$output/build" .
cp -R deploy/compose.yml deploy/server deploy/systemd "$output/"
