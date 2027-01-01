#!/bin/sh
# Verwaltet die Songvelope-Zentrale in Docker; liegt neben docker-compose.yml.
# Manages the Songvelope server in Docker; put it next to docker-compose.yml.
#
#   ./zentrale.sh update [x.y.z]   neueste (oder diese) Version einspielen / install the latest (or this) version
#   ./zentrale.sh rollback         zurück zur Version davor, mit ihren Daten / back to the version before, with its data
#   ./zentrale.sh backup           jetzt sichern / back up now
#   ./zentrale.sh backups          Sicherungen auflisten / list backups
#   ./zentrale.sh restore NAME     Sicherung zurückspielen, auch eine Datei.zip / restore a backup, also a file.zip
#   ./zentrale.sh diagnose         prüfen, was nicht stimmt / find out what is wrong
#   ./zentrale.sh logs             letzte Meldungen / latest messages
#   ./zentrale.sh <…>              jeder andere Befehl der Zentrale / every other command of the server
#
# Für docker-compose.https.yml: COMPOSE_FILE=docker-compose.https.yml in die Datei .env schreiben.
set -eu
cd "$(dirname "$0")"
case "${SSC_LANG:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in de*) german=1 ;; *) german=0 ;; esac
# The server's own commands speak Spanish, French and Italian, too.
export SSC_LANG="${SSC_LANG:-${LC_ALL:-${LC_MESSAGES:-${LANG:-en}}}}"
t() { if [ "$german" = 1 ]; then printf '%s\n' "$1"; else printf '%s\n' "$2"; fi; }
fail() { t "$1" "$2" >&2; exit 1; }
service=songsetcentral
program=/songsetcentral/pocketbase

command -v docker >/dev/null || fail "Docker ist nicht installiert." "Docker is not installed."

setting() { [ -f .env ] && sed -n "s/^$1=//p" .env | tail -n 1 || true; }
save() {
  touch .env
  grep -v "^$1=" .env >.env.new || true
  echo "$1=$2" >>.env.new
  # Schreibt in die vorhandene Datei: Rechte und Besitzer bleiben.
  cat .env.new >.env && : >.env.new
}
# Die Version des Containers steht an seinem Image.
version() {
  id="$(docker compose ps -aq "$service" | head -n 1)"
  [ -n "$id" ] || return 0
  docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$id"
}
# Eine Datei dieses Computers für die Zentrale lesbar in ihren Ordner backups legen.
bring() {
  chmod a+r "$1" 2>/dev/null || true
  docker compose cp "$1" "$service:/songsetcentral/pb_data/backups/$2" >/dev/null
}
start() { docker compose up -d --wait "$service"; }
running() { docker compose exec -T "$service" "$program" "$@" --encryptionEnv=SSC_SETTINGS_KEY --dev=false; }
stopped() { docker compose run --rm -T "$service" "$@" --encryptionEnv=SSC_SETTINGS_KEY --dev=false; }

case "${1:-}" in
  update)
    old="$(version)"
    [ -n "$old" ] || fail "Hier läuft noch keine Zentrale. Starte sie mit: docker compose up -d" "No server runs here yet. Start it with: docker compose up -d"
    before="$(setting SSC_VERSION)"
    save SSC_VERSION "${2:-latest}"
    if [ "${SSC_NO_PULL:-0}" != 1 ] && ! docker compose pull "$service"; then
      save SSC_VERSION "${before:-$old}"
      fail "Die neue Version ließ sich nicht laden. Es bleibt alles, wie es war." "The new version could not be downloaded. Everything stays as it was."
    fi
    # Vor den Daten einer anderen Version sichert die Zentrale beim Start selbst.
    if ! start; then
      docker compose logs --tail 30 "$service" >&2 || true
      save SSC_PREVIOUS_VERSION "$old"
      fail "Die neue Version startet nicht. Zurück zu $old: ./zentrale.sh rollback" "The new version does not start. Back to $old: ./zentrale.sh rollback"
    fi
    new="$(version)"
    save SSC_VERSION "$new"
    if [ "$new" = "$old" ]; then
      t "Version $new läuft schon." "Version $new is running already."
    else
      save SSC_PREVIOUS_VERSION "$old"
      t "Version $new läuft. Zurück zu $old geht mit: ./zentrale.sh rollback" "Version $new is running. Back to $old: ./zentrale.sh rollback"
    fi
    ;;
  rollback)
    old="$(setting SSC_PREVIOUS_VERSION)"
    [ -n "$old" ] || fail "Es gibt keine Version davor. Sie steht nach einem update in der Datei .env." "There is no version before this one. It is in the file .env after an update."
    current="$(version)"
    [ "$old" != "$current" ] || fail "Version $old läuft schon." "Version $old is running already."
    name="$(stopped backups | grep -o "before_update_[0-9_]*_from_$(echo "$old" | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9_-]\{1,\}/_/g')\.zip" | head -n 1 || true)"
    [ -n "$name" ] || fail "Zur Version $old gibt es keine Sicherung mehr. Es bleibt alles, wie es ist." "There is no backup for version $old any more. Everything stays as it is."
    t "Zurück zu $old mit den Daten von vor dem Update ($name)." "Back to $old with the data from before the update ($name)."
    t "Was seitdem geändert wurde, bleibt als Sicherung before_rollback_… erhalten." "What changed since then is kept as backup before_rollback_…."
    docker compose stop "$service"
    stopped backup "before_rollback_$(date +%Y%m%d_%H%M%S)"
    stopped restore "$name"
    save SSC_VERSION "$old"
    save SSC_PREVIOUS_VERSION ""
    start
    t "Version $(version) läuft wieder." "Version $(version) is running again."
    ;;
  restore)
    [ $# -gt 1 ] || fail "Name der Sicherung fehlt, siehe: ./zentrale.sh backups" "The name of the backup is missing, see: ./zentrale.sh backups"
    name="$2"
    if [ -f "$name" ]; then
      name="$(basename "$name" .zip | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9_-]\{1,\}/_/g')"
      running backup before_restore >/dev/null
      bring "$2" "$name.zip"
    fi
    docker compose stop "$service"
    # Was auch geschieht, die Zentrale läuft danach wieder.
    trap 'docker compose up -d "$service"' EXIT
    stopped restore "$name"
    ;;
  org-import)
    [ $# -gt 1 ] && [ -f "$2" ] || fail "Die Datei fehlt: ./zentrale.sh org-import DATEI.tar" "The file is missing: ./zentrale.sh org-import FILE.tar"
    # Legt den Ordner backups an, falls es ihn noch nicht gibt.
    running backup before_import >/dev/null
    bring "$2" import.tar
    shift 2
    running org-import /songsetcentral/pb_data/backups/import.tar "$@"
    ;;
  logs) docker compose logs --tail 100 "$service" ;;
  "" | help | -h | --help) sed -n '5,13s/^# \{0,1\}//p' "$0" ;;
  *) running "$@" ;;
esac
