#!/bin/bash
# Startet die SongSetCentral-Zentrale auf dem Mac: Doppelklick genügt.
# Starts the SongSetCentral server on the Mac: double-click it (or "Start SongSetCentral").
#
# Beim ersten Mal fragt macOS nach: Systemeinstellungen → Datenschutz & Sicherheit → „Dennoch öffnen“.
# Die Zentrale läuft, solange dieses Fenster offen ist.
#
# Sicherung zurückspielen, während sie nicht läuft (im Terminal):
#   "./SongSetCentral starten.command" restore <Name>
#
# The first time macOS asks: System Settings → Privacy & Security → "Open Anyway".
# The server runs as long as this window is open. Restoring a backup while it does not run
# (in the Terminal): "./Start SongSetCentral.command" restore <name>
set -u
# German or English, by the language of the system (SSC_LANG=de|en).
language="${SSC_LANG:-$(defaults read -g AppleLanguages 2>/dev/null | sed -n 's/^[ "]*\([a-z][a-z]\).*/\1/p' | head -n 1)}"
case "${language:-${LANG:-}}" in de*) german=1 ;; *) german=0 ;; esac
t() { if [ "$german" = 1 ]; then printf '%s\n' "$1"; else printf '%s\n' "$2"; fi; }
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA="${SSC_HOME:-$HOME/Library/Application Support/SongSetCentral-Zentrale}"
PORT="${SSC_PORT:-8090}"
export SSC_KEY_DIR="$DATA/keys" SSC_TRUSTED_PROXY_HEADER="${SSC_TRUSTED_PROXY_HEADER:-none}"
mkdir -p "$DATA/pb_data" && chmod 700 "$DATA"
# Eigene Einstellungen (freiwillig), zum Beispiel SSC_SMTP_HOST=…
if [ -f "$DATA/settings.env" ]; then set -a; . "$DATA/settings.env"; set +a; fi
xattr -dr com.apple.quarantine "$HERE" 2>/dev/null

FLAGS=(--dev=false "--dir=$DATA/pb_data" "--hooksDir=$HERE/pb_hooks" "--migrationsDir=$HERE/pb_migrations")
if [ $# -gt 0 ]; then exec "$HERE/pocketbase" "$@" "${FLAGS[@]}"; fi

if curl -sf -m 2 "http://127.0.0.1:$PORT/api/health" >/dev/null; then
  t "Die Zentrale läuft schon (oder Port $PORT ist belegt)." "The server is running already (or port $PORT is taken)."; exit 1
fi
card="$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')"
ip="$(ipconfig getifaddr "${card:-en0}" 2>/dev/null)"
address="http://${ip:-127.0.0.1}:$PORT"

(
  for _ in $(seq 120); do
    if curl -sf -m 2 "http://127.0.0.1:$PORT/api/health" >/dev/null; then open "$address/setup"; exit; fi
    sleep 0.5
  done
) >/dev/null 2>&1 &

t "SongSetCentral-Zentrale $(cat "$HERE/VERSION"): $address" "SongSetCentral server $(cat "$HERE/VERSION"): $address"
t "Daten und Sicherungen: $DATA" "Data and backups: $DATA"
t "Beenden: dieses Fenster schließen oder Ctrl+C." "To stop it: close this window or press Ctrl+C."
command -v caffeinate >/dev/null && caffeinate -i -w $$ &
exec "$HERE/pocketbase" serve "--http=0.0.0.0:$PORT" --hooksWatch=false --automigrate=false "--publicDir=$HERE/pb_public" "${FLAGS[@]}"
