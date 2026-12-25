#!/bin/bash
# Startet die SongSetCentral-Zentrale auf dem Mac: Doppelklick genügt.
#
# Beim ersten Mal fragt macOS nach: Systemeinstellungen → Datenschutz & Sicherheit → „Dennoch öffnen“.
# Die Zentrale läuft, solange dieses Fenster offen ist.
#
# Sicherung zurückspielen, während sie nicht läuft (im Terminal):
#   "./SongSetCentral starten.command" restore <Name>
set -u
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
  echo "Die Zentrale läuft schon (oder Port $PORT ist belegt)."; exit 1
fi
card="$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')"
ip="$(ipconfig getifaddr "${card:-en0}" 2>/dev/null)"
address="http://${ip:-127.0.0.1}:$PORT"

(
  for _ in $(seq 120); do
    if curl -sf -m 2 "http://127.0.0.1:$PORT/api/health" >/dev/null; then open "$address/setup"; exit; fi
    sleep 0.5
  done
) &

echo "SongSetCentral-Zentrale $(cat "$HERE/VERSION"): $address"
echo "Daten und Sicherungen: $DATA"
echo "Beenden: dieses Fenster schließen oder Ctrl+C."
command -v caffeinate >/dev/null && caffeinate -i -w $$ &
exec "$HERE/pocketbase" serve "--http=0.0.0.0:$PORT" --hooksWatch=false "--publicDir=$HERE/pb_public" "${FLAGS[@]}"
