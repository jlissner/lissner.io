#!/usr/bin/env bash
# Selective host prepare (tsc + Vite) and Docker image builds.
# Fingerprints live in .cache/host-build/; skip unchanged work.
# Force full rebuild: HOST_BUILD_FORCE=1 or --force (docker uses --no-cache).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

CACHE_DIR="$ROOT/.cache/host-build"
COMPOSE_BUILD=(bash "$ROOT/scripts/docker-compose.sh" build)
ALL_SERVICES=(api graphql ui ollama admin-app cookbook-app)

FORCE=0
MODE="docker"
SERVICES=()

usage() {
  cat <<'EOF'
Usage: scripts/host-build.sh [prepare|docker] [--force] [service...]

  prepare   Run tsc -b; run Vite only when admin/cookbook/pics/shared/ui-utils sources changed
  docker    Build dirty Compose images only (default)

  --force   Rebuild everything (prepare: always Vite; docker: all services + --no-cache)
  service   Limit docker mode to these Compose services (admin-app|cookbook-app|api|graphql|ui|ollama)

Env: HOST_BUILD_FORCE=1 same as --force
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    prepare | docker)
      MODE="$1"
      shift
      ;;
    --force)
      FORCE=1
      shift
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    api | graphql | ui | ollama | admin-app | cookbook-app)
      SERVICES+=("$1")
      shift
      ;;
    *)
      echo "host-build: unknown argument: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ "${HOST_BUILD_FORCE:-}" == "1" ]]; then
  FORCE=1
fi

mkdir -p "$CACHE_DIR"

# Stable content hash of listed paths (files and/or directory trees).
hash_paths() {
  local -a roots=("$@")
  local -a files=()
  local root
  for root in "${roots[@]}"; do
    if [[ -f "$root" ]]; then
      files+=("$root")
    elif [[ -d "$root" ]]; then
      while IFS= read -r -d '' f; do
        files+=("$f")
      done < <(
        find "$root" -type f \
          ! -path '*/node_modules/*' \
          ! -path '*/.git/*' \
          -print0 2>/dev/null || true
      )
    fi
  done
  if [[ ${#files[@]} -eq 0 ]]; then
    printf '%s\n' "empty"
    return
  fi
  local sorted
  sorted="$(printf '%s\n' "${files[@]}" | LC_ALL=C sort -u)"
  printf '%s\n' "$sorted" | xargs -d '\n' sha256sum | sha256sum | awk '{print $1}'
}

read_fp() {
  local key="$1"
  if [[ -f "$CACHE_DIR/$key.fp" ]]; then
    cat "$CACHE_DIR/$key.fp"
  fi
}

write_fp() {
  local key="$1"
  local value="$2"
  printf '%s\n' "$value" >"$CACHE_DIR/$key.fp"
}

is_dirty() {
  local key="$1"
  local current="$2"
  if [[ "$FORCE" -eq 1 ]]; then
    return 0
  fi
  local prev
  prev="$(read_fp "$key")"
  [[ -z "$prev" || "$prev" != "$current" ]]
}

WORKSPACE_MANIFESTS=(
  package.json
  package-lock.json
  packages/shared/package.json
  packages/admin/package.json
  packages/cookbook/package.json
  packages/server/package.json
  packages/graphql/package.json
  packages/pics/package.json
  packages/ui-utils/package.json
  packages/db/package.json
)

DOCKER_PROD_DIR="$CACHE_DIR/docker-prod"

fingerprint_docker_prod_deps() {
  hash_paths config/docker.npmrc "${WORKSPACE_MANIFESTS[@]}"
}

# Installs production deps on the host; graphql images COPY this tree (no in-container npm).
ensure_docker_prod_deps() {
  local hash
  hash="$(fingerprint_docker_prod_deps)"
  if [[ "$FORCE" -ne 1 ]] \
    && ! is_dirty docker-prod-deps "$hash" \
    && [[ -d "$DOCKER_PROD_DIR/node_modules" ]]; then
    echo "host-build: skip prod deps (unchanged)"
    return 0
  fi

  echo "host-build: npm ci --omit=dev on host → $DOCKER_PROD_DIR"
  rm -rf "$DOCKER_PROD_DIR"
  mkdir -p "$DOCKER_PROD_DIR/packages"
  cp package.json package-lock.json "$DOCKER_PROD_DIR/"
  cp config/docker.npmrc "$DOCKER_PROD_DIR/.npmrc"
  for pkg_json in packages/*/package.json; do
    local pkg
    pkg="$(basename "$(dirname "$pkg_json")")"
    mkdir -p "$DOCKER_PROD_DIR/packages/$pkg"
    cp "$pkg_json" "$DOCKER_PROD_DIR/packages/$pkg/"
  done
  (cd "$DOCKER_PROD_DIR" && npm ci --omit=dev --legacy-peer-deps)
  write_fp docker-prod-deps "$hash"
}

fingerprint_api() {
  hash_paths \
    config/docker.npmrc \
    config/docker-apt-timeouts.conf \
    config/docker-npm-ci.sh \
    packages/server/Dockerfile \
    "${WORKSPACE_MANIFESTS[@]}" \
    packages/shared/dist \
    packages/server/dist
}

fingerprint_graphql() {
  local prod_fp
  prod_fp="$(read_fp docker-prod-deps)"
  hash_paths \
    config/docker.npmrc \
    packages/graphql/Dockerfile \
    "${WORKSPACE_MANIFESTS[@]}" \
    packages/shared/dist \
    packages/graphql/dist \
    "$prod_fp"
}

fingerprint_ui() {
  hash_paths \
    packages/pics/Dockerfile \
    packages/pics/dist \
    config/nginx.conf
}

fingerprint_admin_app() {
  hash_paths \
    packages/admin/Dockerfile \
    packages/admin/dist \
    config/nginx.conf
}

fingerprint_cookbook_app() {
  hash_paths \
    packages/cookbook/Dockerfile \
    packages/cookbook/dist \
    config/nginx.conf
}

fingerprint_ollama() {
  hash_paths docker/ollama
}

# Sources that affect the Vite production bundle (not dist).
fingerprint_pics_build() {
  hash_paths \
    packages/pics/package.json \
    packages/pics/vite.config.ts \
    packages/pics/tsconfig.json \
    packages/pics/index.html \
    packages/pics/src \
    packages/pics/public \
    packages/shared/package.json \
    packages/shared/tsconfig.json \
    packages/shared/tsconfig.base.json \
    packages/shared/src \
    packages/ui-utils/package.json \
    packages/ui-utils/vite.config.ts \
    packages/ui-utils/tsconfig.json \
    packages/ui-utils/src
}

fingerprint_admin_build() {
  hash_paths \
    packages/admin/package.json \
    packages/admin/vite.config.ts \
    packages/admin/tsconfig.json \
    packages/admin/index.html \
    packages/admin/src \
    packages/admin/public \
    packages/shared/package.json \
    packages/shared/tsconfig.json \
    packages/shared/tsconfig.base.json \
    packages/shared/src \
    packages/ui-utils/package.json \
    packages/ui-utils/vite.config.ts \
    packages/ui-utils/tsconfig.json \
    packages/ui-utils/src
}

fingerprint_cookbook_build() {
  hash_paths \
    packages/cookbook/package.json \
    packages/cookbook/vite.config.mjs \
    packages/cookbook/index.html \
    packages/cookbook/src \
    packages/cookbook/public
}

run_prepare() {
  echo "host-build: prepare — tsc -b"
  npx tsc -b

  local pics_hash
  pics_hash="$(fingerprint_pics_build)"

  local admin_hash
  admin_hash="$(fingerprint_admin_build)"

  local cookbook_hash
  cookbook_hash="$(fingerprint_cookbook_build)"

  if is_dirty pics-build "$pics_hash" || is_dirty admin-build "$admin_hash" || is_dirty cookbook-build "$cookbook_hash"; then
    echo "host-build: prepare — Vite (pics/admin/cookbook/shared/ui-utils sources changed or --force)"
    npm run build -w @lissner/ui-utils
    npm run build -w @lissner/admin
    npm run build -w @lissner/pics
    npm run build -w @lissner/cookbook
    write_fp pics-build "$pics_hash"
    write_fp admin-build "$admin_hash"
    write_fp cookbook-build "$cookbook_hash"
  else
    echo "host-build: prepare — skip Vite (unchanged)"
  fi
}

run_docker() {
  local -a targets=()
  if [[ ${#SERVICES[@]} -gt 0 ]]; then
    targets=("${SERVICES[@]}")
  else
    targets=("${ALL_SERVICES[@]}")
  fi

  local -a dirty=()
  local -a skipped=()
  local -A hashes=()
  local svc hash

  for svc in "${targets[@]}"; do
    case "$svc" in
      api) hash="$(fingerprint_api)" ;;
      graphql) hash="$(fingerprint_graphql)" ;;
      ui) hash="$(fingerprint_ui)" ;;
      admin-app) hash="$(fingerprint_admin_app)" ;;
      cookbook-app) hash="$(fingerprint_cookbook_app)" ;;
      ollama) hash="$(fingerprint_ollama)" ;;
      *)
        echo "host-build: unknown service: $svc" >&2
        exit 1
        ;;
    esac
    hashes["$svc"]="$hash"
    if is_dirty "$svc" "$hash"; then
      dirty+=("$svc")
    else
      skipped+=("$svc")
    fi
  done

  if [[ ${#skipped[@]} -gt 0 ]]; then
    echo "host-build: skip unchanged: ${skipped[*]}"
  fi

  if [[ ${#dirty[@]} -eq 0 ]]; then
    echo "host-build: nothing to build"
    return 0
  fi

  local need_prod_deps=0
  for svc in "${dirty[@]}"; do
  case "$svc" in
    api | graphql) need_prod_deps=1 ;;
  esac
  done
  if [[ "$need_prod_deps" -eq 1 ]]; then
    ensure_docker_prod_deps
  fi

  local -a build_args=()
  if [[ "$FORCE" -eq 1 ]]; then
    build_args+=(--no-cache)
    echo "host-build: force rebuild (--no-cache): ${dirty[*]}"
  else
    echo "host-build: building: ${dirty[*]}"
  fi

  "${COMPOSE_BUILD[@]}" "${build_args[@]}" "${dirty[@]}"

  for svc in "${dirty[@]}"; do
    write_fp "$svc" "${hashes[$svc]}"
  done
}

case "$MODE" in
  prepare) run_prepare ;;
  docker) run_docker ;;
esac
