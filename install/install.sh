#!/usr/bin/env bash
# Installs or updates the SongSetCentral server on Linux with systemd; see
# usage() below, or: bash install.sh --help
# Speaks German or English, by the language of the system (SSC_LANG=de|en).
set -euo pipefail

REPO="tvyzqx/songsetcentral-server"
mode="lan" domain="" bundle="" version="" update=0
case "${SSC_LANG:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in de*) german=1 ;; *) german=0 ;; esac
# t GERMAN ENGLISH
t() { if [ "$german" = 1 ]; then printf '%s\n' "$1"; else printf '%s\n' "$2"; fi; }
fail() { echo "$(t FEHLER ERROR): $(t "$1" "$2")" >&2; exit 1; }

usage() {
  if [ "$german" = 1 ]; then
    cat <<'T'
Installiert oder aktualisiert die SongSetCentral-Zentrale auf Linux mit systemd.

  sudo bash install.sh                            eigenes Netz: http://<Adresse>:8090
  sudo bash install.sh --domain chor.example.org  eigene Domain, https automatisch (Ports 80 und 443)
  sudo bash install.sh --proxy                    hinter eigenem Reverse-Proxy: 127.0.0.1:8090

  --bundle DATEI    aus einem vorhandenen Paket (.tar.gz) statt aus dem Internet
  --version X.Y.Z   eine bestimmte Version
  --update          vorhandene Zentrale aktualisieren, Einstellungen bleiben

Legt an: Benutzer songsetcentral, /opt/songsetcentral (Programm),
/var/lib/songsetcentral (Daten), /etc/songsetcentral (Einstellungen),
Dienst songsetcentral und den Befehl songsetcentral.
T
  else
    cat <<'T'
Installs or updates the SongSetCentral server on Linux with systemd.

  sudo bash install.sh                             own network: http://<address>:8090
  sudo bash install.sh --domain choir.example.org  own domain, https by itself (ports 80 and 443)
  sudo bash install.sh --proxy                     behind your own reverse proxy: 127.0.0.1:8090

  --bundle FILE     from a package (.tar.gz) you have instead of the internet
  --version X.Y.Z   a certain version
  --update          update the server that is there, keeping its settings

Creates: the user songsetcentral, /opt/songsetcentral (program),
/var/lib/songsetcentral (data), /etc/songsetcentral (settings),
the service songsetcentral and the command songsetcentral.
T
  fi
}

while [ $# -gt 0 ]; do
  case "$1" in
    --domain) [ $# -gt 1 ] || fail "--domain braucht einen Namen" "--domain needs a name"; domain="$2"; mode="domain"; shift ;;
    --proxy) mode="proxy" ;;
    --bundle) [ $# -gt 1 ] || fail "--bundle braucht eine Datei" "--bundle needs a file"; bundle="$2"; shift ;;
    --version) [ $# -gt 1 ] || fail "--version braucht eine Nummer" "--version needs a number"; version="$2"; shift ;;
    --update) update=1 ;;
    -h | --help) usage; exit 0 ;;
    *) fail "Unbekannte Angabe: $1" "Unknown option: $1" ;;
  esac
  shift
done

[ "$(id -u)" = 0 ] || fail "Bitte mit sudo aufrufen." "Please run it with sudo."
[ -d /run/systemd/system ] || fail "Dieses Skript braucht systemd. Nimm sonst Docker." "This script needs systemd. Use Docker instead."
[[ -z "$domain" || "$domain" =~ ^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$ ]] || fail "Keine Domain: $domain" "Not a domain: $domain"
case "$(uname -m)" in
  x86_64 | amd64) arch=amd64 ;;
  aarch64 | arm64) arch=arm64 ;;
  *) fail "Für diesen Prozessor ($(uname -m)) gibt es kein Paket." "There is no package for this processor ($(uname -m))." ;;
esac
for tool in tar gzip sha256sum runuser useradd; do
  command -v "$tool" >/dev/null || fail "$tool fehlt auf diesem System." "$tool is missing on this system."
done

ENV=/etc/songsetcentral/songsetcentral.env
installed=0
[ -f "$ENV" ] && installed=1
[ "$update" = 0 ] || [ "$installed" = 1 ] || fail "Hier ist noch keine Zentrale installiert." "No server is installed here yet."

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

if [ -z "$bundle" ]; then
  command -v curl >/dev/null || fail "curl fehlt auf diesem System." "curl is missing on this system."
  if [ -z "$version" ]; then
    # The address of the latest release ends with its version.
    version="$(curl -fsSLo /dev/null -w '%{url_effective}' "https://github.com/$REPO/releases/latest" | sed 's#.*/v##')" ||
      fail "Die neueste Version lässt sich nicht abfragen." "The latest version cannot be looked up."
  fi
  [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+ ]] || fail "Keine veröffentlichte Version gefunden." "No released version found."
  if [ "$update" = 1 ] && [ "$(cat /opt/songsetcentral/current/VERSION 2>/dev/null)" = "$version" ]; then
    t "Version $version ist schon installiert." "Version $version is installed already."
    exit 0
  fi
  file="songsetcentral-server-$version-linux-$arch.tar.gz"
  t "Lade $file …" "Downloading $file …"
  curl -fL --progress-bar -o "$tmp/$file" "https://github.com/$REPO/releases/download/v$version/$file"
  curl -fsSL -o "$tmp/SHA256SUMS" "https://github.com/$REPO/releases/download/v$version/SHA256SUMS"
  (cd "$tmp" && grep " $file\$" SHA256SUMS | sha256sum -c --quiet -) || fail "Die Prüfsumme stimmt nicht." "The checksum is wrong."
  bundle="$tmp/$file"
fi
[ -f "$bundle" ] || fail "Es gibt keine Datei $bundle." "There is no file $bundle."
case "$bundle" in *-linux-"$arch".tar.gz) ;; *) fail "$bundle passt nicht zu diesem Computer (linux-$arch)." "$bundle does not fit this computer (linux-$arch)." ;; esac

mkdir "$tmp/unpack"
tar -xzf "$bundle" -C "$tmp/unpack" --no-same-owner
src="$(find "$tmp/unpack" -mindepth 1 -maxdepth 1 -type d -name 'songsetcentral-server-*' | head -n 1)"
[ -n "$src" ] && [ -x "$src/pocketbase" ] || fail "$bundle ist kein Paket der Zentrale." "$bundle is not a package of the server."
version="$(cat "$src/VERSION")"

id songsetcentral >/dev/null 2>&1 ||
  useradd --system --user-group --home-dir /var/lib/songsetcentral --shell "$(command -v nologin || echo /bin/false)" songsetcentral
install -d -o songsetcentral -g songsetcentral -m 750 /var/lib/songsetcentral
install -d -o songsetcentral -g songsetcentral -m 700 /var/lib/songsetcentral/pb_data /var/lib/songsetcentral/keys
install -d -m 755 /opt/songsetcentral /etc/songsetcentral

# Settings: made once, never overwritten. The key is random for every installation.
# No SSC_SETTINGS_KEY: a backup would then be useless on a new computer without it.
random() { head -c 256 /dev/urandom | sha256sum | cut -c1-32; }
if [ "$installed" = 0 ]; then
  case "$mode" in
    lan) serve="--http=0.0.0.0:8090" url="" proxy="none" ;;
    proxy) serve="--http=127.0.0.1:8090" url="" proxy="X-Forwarded-For" ;;
    domain) serve="$domain" url="https://$domain" proxy="none" ;;
  esac
  install -m 640 -o root -g songsetcentral /dev/null "$ENV"
  cat >"$ENV" <<T
# $(t "Einstellungen der SongSetCentral-Zentrale. Nach Änderungen: systemctl restart songsetcentral" "Settings of the SongSetCentral server. After changes: systemctl restart songsetcentral")
SSC_SERVE="$serve"
SSC_URL="$url"
SSC_TRUSTED_PROXY_HEADER="$proxy"
SSC_INVITE_KEY="$(random)"
SSC_BACKUP_CRON="0 3 * * *"
SSC_BACKUP_KEEP="14"
# $(t "E-Mail für vergessene Passwörter (freiwillig):" "Email for forgotten passwords (optional):")
#SSC_SMTP_HOST="mail.example.org"
#SSC_SMTP_PORT="587"
#SSC_SMTP_USER="chor@example.org"
#SSC_SMTP_PASSWORD=""
#SSC_MAIL_FROM="chor@example.org"
# $(t "Zweite, verschlüsselte Kopie der Sicherungen (empfohlen), Anleitung: betrieb.de.md:" "Second, encrypted copy of the backups (recommended), guide: betrieb.en.md:")
#SSC_BACKUP_DIR="/mnt/nas/songsetcentral"
# $(t "Eigene Seiten für Impressum, Datenschutz und Nutzungsbedingungen, falls die Texte nicht unter /operator stehen:" "Your own pages for legal notice, privacy policy and terms of use, if the texts are not at /operator:")
#SSC_IMPRINT_URL="https://example.org/impressum"
#SSC_PRIVACY_URL="https://example.org/datenschutz"
#SSC_TERMS_URL="https://example.org/nutzungsbedingungen"
T
elif [ "$mode" != lan ]; then
  t "Die Einstellungen in $ENV bleiben, wie sie sind." "The settings in $ENV stay as they are."
fi

target="/opt/songsetcentral/$(basename "$src")"
previous="$(readlink -f /opt/songsetcentral/current 2>/dev/null || true)"
[ "$installed" = 0 ] || systemctl stop songsetcentral 2>/dev/null || true
rm -rf "$target.new"
cp -R "$src" "$target.new"
chown -R root:root "$target.new"
rm -rf "$target"
mv "$target.new" "$target"
ln -sfn "$target" /opt/songsetcentral/current
install -m 644 "$target/install/songsetcentral.service" /etc/systemd/system/songsetcentral.service
install -m 755 "$target/install/songsetcentral" /usr/local/bin/songsetcentral
systemctl daemon-reload
systemctl enable -q songsetcentral
systemctl restart songsetcentral

# With a domain the server answers on 443, otherwise on 8090.
value() { sed -n "s/^$1=//p" "$ENV" | tr -d '"'; }
serve="$(value SSC_SERVE)"
case "$serve" in --http=*) port="${serve##*:}" ;; *) port=443 ;; esac
up=0
for _ in $(seq 120); do
  if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null && systemctl is-active -q songsetcentral; then up=1; break; fi
  sleep 0.5
done
if [ "$up" = 0 ]; then
  journalctl -u songsetcentral -n 30 --no-pager >&2 || true
  if [ -n "$previous" ] && [ "$previous" != "$target" ] && [ -d "$previous" ]; then
    t "Zurück zur alten Version: ln -sfn $previous /opt/songsetcentral/current" "Back to the former version: ln -sfn $previous /opt/songsetcentral/current" >&2
    t "Danach: songsetcentral restore <Sicherung before_update_…> (siehe: songsetcentral backups)" "Then: songsetcentral restore <backup before_update_…> (see: songsetcentral backups)" >&2
  fi
  fail "Die Zentrale startet nicht. Die Meldungen stehen oben." "The server does not start. Its messages are above."
fi

# Keep the version before this one, remove older ones.
for old in /opt/songsetcentral/songsetcentral-server-*; do
  [ "$old" = "$target" ] || [ "$old" = "$previous" ] || rm -rf "$old"
done

echo
t "SongSetCentral-Zentrale $version läuft." "The SongSetCentral server $version is running."
songsetcentral setup
t "Weitere Befehle: songsetcentral help" "More commands: songsetcentral help"
