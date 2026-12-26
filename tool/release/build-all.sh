#!/usr/bin/env bash
# Builds everything a release needs into OUT (default build/release): the web
# app from the app repository, the bundles for Linux, macOS and Windows, SHA256SUMS,
# install.sh, the compose files and, with IMAGE=1, the Docker image.
#
#   APP_DIR=/path/to/SongSetCentral tool/release/build-all.sh
#
# WEB_DIR takes an existing web build instead. Publishes nothing.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OUT="${OUT:-$ROOT/build/release}"
if [ -z "${WEB_DIR:-}" ]; then
  : "${APP_DIR:?set APP_DIR to a checkout of the app, or WEB_DIR to its web build}"
  # No CDN: the app loads nothing from other servers.
  (cd "$APP_DIR" && flutter build web --release --no-web-resources-cdn --no-wasm-dry-run) >&2
  WEB_DIR="$APP_DIR/build/web"
fi
rm -rf "$OUT"
mkdir -p "$OUT"
export OUT WEB_DIR
export APP_LOCK="${APP_LOCK:-${APP_DIR:+$APP_DIR/pubspec.lock}}"
for platform in linux-amd64 linux-arm64 macos-arm64 macos-amd64 windows-amd64; do
  PLATFORM=$platform "$ROOT/tool/server-dist/build-bundle.sh"
done
cp "$ROOT/install/install.sh" "$ROOT/install/docker-compose.yml" "$ROOT/install/docker-compose.https.yml" "$ROOT/install/zentrale.sh" "$OUT/"
tar -xzOf "$OUT"/*-linux-amd64.tar.gz --wildcards '*/LICENSES/sbom.cdx.json' >"$OUT/sbom.cdx.json"
if [ "${IMAGE:-0}" = 1 ]; then
  BUNDLE="$(ls "$OUT"/*-linux-amd64.tar.gz)" IMAGE="${IMAGE_NAME:-}" "$ROOT/tool/server-dist/build-image.sh"
fi
