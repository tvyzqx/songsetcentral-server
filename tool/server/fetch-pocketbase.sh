#!/usr/bin/env bash
# Downloads the pinned PocketBase binary into a cache and prints its path; its
# licence is cached next to it as LICENSE.md. Used by the server tests
# (tool/check.sh), `make backend` and the server bundle
# (tool/server-dist/build-bundle.sh).
#
#   fetch-pocketbase.sh <pocketbase-version> [<os>_<arch>]
#       e.g. fetch-pocketbase.sh 0.40.6              (this machine)
#            fetch-pocketbase.sh 0.40.6 linux_arm64  (another platform)
#
# The cache is ${SSC_CACHE:-${XDG_CACHE_HOME:-~/.cache}/songsetcentral}. The
# download is verified against the SHA-256 sums pinned in pocketbase.sha256
# next to this script (#1761), not against the checksums.txt of the host it
# comes from: the binary is part of every server bundle and image, and a file
# changed on that host would match a checksums.txt changed with it. A version
# or platform without a pinned sum is refused. Raising PB_VERSION replaces the
# sums (docs/development/dependencies.md).
#
# POCKETBASE_DOWNLOAD_URL is another address the release files are fetched
# from (a mirror, the test); the pinned sums apply to it as well.
set -euo pipefail

PB_VERSION="${1:?usage: fetch-pocketbase.sh <pocketbase-version>}"
PB_VERSION="${PB_VERSION#v}"
PLATFORM="${2:-}"

cache="${SSC_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/songsetcentral}/pocketbase/$PB_VERSION"
if [ -n "$PLATFORM" ]; then
  case "$PLATFORM" in
    linux_amd64 | linux_arm64 | darwin_amd64 | darwin_arm64 | windows_amd64) ;;
    *) echo "unsupported platform: $PLATFORM" >&2; exit 1 ;;
  esac
  os="${PLATFORM%_*}"
  arch="${PLATFORM#*_}"
  cache="$cache/$PLATFORM"
fi
bin="$cache/pocketbase"
exe=pocketbase
[ "${os:-}" != windows ] || exe=pocketbase.exe

if [ -x "$bin" ] && [ -f "$cache/LICENSE.md" ]; then
  echo "$bin"
  exit 0
fi

if [ -z "$PLATFORM" ]; then
  case "$(uname -s)" in
    Linux) os=linux ;;
    Darwin) os=darwin ;;
    *) echo "unsupported OS: $(uname -s)" >&2; exit 1 ;;
  esac
  case "$(uname -m)" in
    x86_64 | amd64) arch=amd64 ;;
    aarch64 | arm64) arch=arm64 ;;
    *) echo "unsupported architecture: $(uname -m)" >&2; exit 1 ;;
  esac
fi

zip="pocketbase_${PB_VERSION}_${os}_${arch}.zip"
sums="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/pocketbase.sha256"
pinned="$(grep " $zip\$" "$sums" || true)"
if [ -z "$pinned" ]; then
  echo "fetch-pocketbase: no pinned SHA-256 for $zip in $sums (docs/development/dependencies.md)" >&2
  exit 1
fi
# PocketBase releases live on ganigeorgiev.com since v0.41 (GitHub is archived at
# v0.40.6). This documented URL redirects to the release file.
base="${POCKETBASE_DOWNLOAD_URL:-https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

curl -fsSL -o "$tmp/$zip" "$base/$zip"
if ! (cd "$tmp" && sha256sum -c - <<<"$pinned" >/dev/null 2>&1); then
  echo "fetch-pocketbase: $zip from $base does not match the SHA-256 pinned in $sums" >&2
  exit 1
fi
unzip -q -o "$tmp/$zip" "$exe" LICENSE.md -d "$tmp"
mkdir -p "$cache"
install -m 644 "$tmp/LICENSE.md" "$cache/LICENSE.md"
# Atomic: tests that start in parallel must not run a half-written file.
install -m 755 "$tmp/$exe" "$bin.$$"
mv -f "$bin.$$" "$bin"
echo "$bin"
