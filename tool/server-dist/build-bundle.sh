#!/usr/bin/env bash
# Builds a server bundle:
#
#   songsetcentral-server-<version>-<platform>.tar.gz   (.zip for Windows)
#     songsetcentral-server-<version>/
#       pocketbase        the pinned PocketBase (PB_VERSION, checksum verified)
#       pb_hooks/         server/pb_hooks, stamped with the version
#       pb_migrations/    server/pb_migrations
#       pb_public/        the web app
#       install/          Linux: install.sh with the service and the command
#       SongSetCentral starten.*   macOS and Windows: start by double-click
#       VERSION, LICENSES/ (with sbom.cdx.json, the list of all parts)
#
# and (re)writes SHA256SUMS for all bundles in the output directory.
#
# Environment:
#   PLATFORM        linux-amd64, linux-arm64, macos-amd64, macos-arm64 or
#                   windows-amd64 (default: Linux on this machine's processor)
#   OUT             output directory (default: build/server-dist)
#   WEB_DIR         the web app's build, required (`flutter build web` in the
#                   app repository, see tool/release/build-all.sh)
#   APP_LOCK        the app's pubspec.lock, for the versions in the list of parts
#   SERVER_VERSION  version (default: tool/release/version-stamp.sh)
#   PB_VERSION      PocketBase version (default: PB_VERSION in the Makefile)
#
# Prints the path of the bundle.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
fail() { echo "build-bundle: $*" >&2; exit 1; }

if [ -z "${PLATFORM:-}" ]; then
  case "$(uname -m)" in
    x86_64 | amd64) PLATFORM=linux-amd64 ;;
    aarch64 | arm64) PLATFORM=linux-arm64 ;;
    *) fail "unsupported architecture: $(uname -m); set PLATFORM" ;;
  esac
fi
case "$PLATFORM" in
  linux-amd64 | linux-arm64 | windows-amd64) pb_platform="${PLATFORM/-/_}" ;;
  macos-amd64 | macos-arm64) pb_platform="darwin_${PLATFORM#macos-}" ;;
  *) fail "unknown PLATFORM $PLATFORM" ;;
esac

SRC="$ROOT"
OUT="${OUT:-$ROOT/build/server-dist}"
# Absolute, so the printed path works from any directory (#1064).
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
PB_VERSION="${PB_VERSION:-$(sed -n 's/^PB_VERSION *?= *//p' "$ROOT/Makefile")}"
[ -n "$PB_VERSION" ] || fail "no PB_VERSION"
version="${SERVER_VERSION:-$("$ROOT/tool/release/version-stamp.sh" "$SRC")}"

[ -n "${WEB_DIR:-}" ] || fail "set WEB_DIR to the build of the web app"
[ -f "$WEB_DIR/index.html" ] || fail "no web build in $WEB_DIR (index.html missing)"

pb="$("$ROOT/tool/server/fetch-pocketbase.sh" "$PB_VERSION" "$pb_platform")"

name="songsetcentral-server-$version"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
dir="$tmp/$name"
mkdir -p "$dir/LICENSES"

exe=pocketbase
[ "$PLATFORM" != windows-amd64 ] || exe=pocketbase.exe
install -m 755 "$pb" "$dir/$exe"
case "$PLATFORM" in
  linux-*)
    mkdir "$dir/install"
    cp "$SRC/install/install.sh" "$SRC/install/songsetcentral" "$SRC/install/songsetcentral.service" "$dir/install/"
    ;;
  macos-*) cp "$SRC/install/desktop/"*.command "$dir/" ;;
  windows-*) cp "$SRC/install/desktop/"*.bat "$SRC/install/desktop/"*.ps1 "$dir/" ;;
esac
cp -R "$SRC/server/pb_hooks" "$SRC/server/pb_migrations" "$dir/"
# Local stamps and placeholders are not part of a bundle.
rm -f "$dir/pb_hooks/ssc-version.txt" "$dir/pb_hooks/.gitkeep" "$dir/pb_migrations/.gitkeep"
echo "$version" >"$dir/pb_hooks/ssc-version.txt"
cp -R "$WEB_DIR" "$dir/pb_public"
# Flutter ships four ways to draw; the build names the one it uses. The files
# of the others and the debug symbols are never loaded (20 MB).
if grep -q '"renderer":"canvaskit"' "$dir/pb_public/flutter_bootstrap.js" 2>/dev/null &&
  ! grep -qE '"renderer":"(skwasm|wimp)' "$dir/pb_public/flutter_bootstrap.js"; then
  find "$dir/pb_public/canvaskit" -type f \( -name 'skwasm*' -o -name 'wimp*' -o -name '*.symbols' \) -delete
fi
# Sent as they are to browsers that take it (pb_hooks/lib/web.js): a third of
# the size for a central without a proxy in front.
find "$dir/pb_public" -type f \( -name '*.js' -o -name '*.wasm' -o -name '*.ttf' \) \
  -size +20k -exec gzip -9 -k -n -f {} +
echo "$version" >"$dir/VERSION"
cp "$SRC/LICENSE" "$dir/LICENSES/SongSetCentral-server.txt"
# The web app has a license of its own (MIT with the Commons Clause).
cp "$SRC/tool/server-dist/LICENSE-app.txt" "$dir/LICENSES/SongSetCentral-app.txt"
cp "$SRC/THIRD_PARTY_NOTICES.md" "$dir/LICENSES/"
cp "$(dirname "$pb")/LICENSE.md" "$dir/LICENSES/PocketBase.md"
# Everything the bundle consists of, for security scanners (CycloneDX).
python3 "$ROOT/tool/release/sbom.py" "$dir" "$PB_VERSION" "${APP_LOCK:-}" >"$dir/LICENSES/sbom.cdx.json"
# Readable for every user (the image runs the server as another user than
# the files' owner), writable only for the owner, whatever the sources had.
chmod -R u+rwX,go+rX,go-w "$dir"

mkdir -p "$OUT"
archive="$OUT/$name-$PLATFORM.tar.gz"
[ "$PLATFORM" != windows-amd64 ] || archive="$OUT/$name-$PLATFORM.zip"
# Reproducible: sorted, no owners, the commit time as file time.
mtime="$(git -C "$SRC" log -1 --format=%ct 2>/dev/null || date +%s)"
if [ "$PLATFORM" = windows-amd64 ]; then
  find "$tmp/$name" -exec touch -d "@$mtime" {} +
  (cd "$tmp" && rm -f "$archive.part" && python3 -m zipfile -c "$archive.part" "$name")
else
  tar --sort=name --owner=0 --group=0 --numeric-owner --mtime="@$mtime" \
    -C "$tmp" -cf - "$name" | gzip -n >"$archive.part"
fi
mv "$archive.part" "$archive"

(cd "$OUT" && find . -maxdepth 1 -name 'songsetcentral-server-*' ! -name '*.part' -printf '%f\n' | sort | xargs sha256sum >SHA256SUMS)
echo "$archive"
