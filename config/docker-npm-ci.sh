#!/bin/sh
# Retry npm ci inside image builds (native modules for api still install in-container).
set -e
workspace="$1"
attempt=1
max=5
while [ "$attempt" -le "$max" ]; do
  if npm ci --omit=dev --legacy-peer-deps -w "$workspace"; then
    exit 0
  fi
  echo "docker-npm-ci: attempt ${attempt}/${max} failed for ${workspace}, waiting 45s…" >&2
  sleep 45
  attempt=$((attempt + 1))
done
echo "docker-npm-ci: gave up after ${max} attempts" >&2
exit 1