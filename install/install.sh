#!/usr/bin/env bash
# Installiert oder aktualisiert die SongSetCentral-Zentrale auf Linux mit systemd.
#
#   sudo bash install.sh                            eigenes Netz: http://<Adresse>:8090
#   sudo bash install.sh --domain chor.example.org  eigene Domain, https automatisch (Ports 80 und 443)
#   sudo bash install.sh --proxy                    hinter eigenem Reverse-Proxy: 127.0.0.1:8090
#
#   --bundle DATEI    aus einem vorhandenen Paket (.tar.gz) statt aus dem Internet
#   --version X.Y.Z   eine bestimmte Version
#   --update          vorhandene Zentrale aktualisieren, Einstellungen bleiben
#
# Legt an: Benutzer songsetcentral, /opt/songsetcentral (Programm),
# /var/lib/songsetcentral (Daten), /etc/songsetcentral (Einstellungen),
# Dienst songsetcentral und den Befehl songsetcentral.
set -euo pipefail

REPO="tvyzqx/songsetcentral-server"
mode="lan" domain="" bundle="" version="" update=0
fail() { echo "FEHLER: $*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --domain) domain="${2:?--domain braucht einen Namen}"; mode="domain"; shift ;;
    --proxy) mode="proxy" ;;
    --bundle) bundle="${2:?--bundle braucht eine Datei}"; shift ;;
    --version) version="${2:?--version braucht eine Nummer}"; shift ;;
    --update) update=1 ;;
    -h | --help) sed -n '2,/^set /p' "$0" | sed '$d; s/^# \{0,1\}//'; exit 0 ;;
    *) fail "Unbekannte Angabe: $1" ;;
  esac
  shift
done

[ "$(id -u)" = 0 ] || fail "Bitte mit sudo aufrufen."
[ -d /run/systemd/system ] || fail "Dieses Skript braucht systemd. Nimm sonst Docker."
[[ -z "$domain" || "$domain" =~ ^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$ ]] || fail "Keine Domain: $domain"
case "$(uname -m)" in
  x86_64 | amd64) arch=amd64 ;;
  aarch64 | arm64) arch=arm64 ;;
  *) fail "Für diesen Prozessor ($(uname -m)) gibt es kein Paket." ;;
esac
for tool in tar gzip sha256sum runuser useradd; do
  command -v "$tool" >/dev/null || fail "$tool fehlt auf diesem System."
done

ENV=/etc/songsetcentral/songsetcentral.env
installed=0
[ -f "$ENV" ] && installed=1
[ "$update" = 0 ] || [ "$installed" = 1 ] || fail "Hier ist noch keine Zentrale installiert."

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

if [ -z "$bundle" ]; then
  command -v curl >/dev/null || fail "curl fehlt auf diesem System."
  if [ -z "$version" ]; then
    # The address of the latest release ends with its version.
    version="$(curl -fsSLo /dev/null -w '%{url_effective}' "https://github.com/$REPO/releases/latest" | sed 's#.*/v##')" ||
      fail "Die neueste Version lässt sich nicht abfragen."
  fi
  [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+ ]] || fail "Keine veröffentlichte Version gefunden."
  if [ "$update" = 1 ] && [ "$(cat /opt/songsetcentral/current/VERSION 2>/dev/null)" = "$version" ]; then
    echo "Version $version ist schon installiert."
    exit 0
  fi
  file="songsetcentral-server-$version-linux-$arch.tar.gz"
  echo "Lade $file …"
  curl -fL --progress-bar -o "$tmp/$file" "https://github.com/$REPO/releases/download/v$version/$file"
  curl -fsSL -o "$tmp/SHA256SUMS" "https://github.com/$REPO/releases/download/v$version/SHA256SUMS"
  (cd "$tmp" && grep " $file\$" SHA256SUMS | sha256sum -c --quiet -) || fail "Die Prüfsumme stimmt nicht."
  bundle="$tmp/$file"
fi
[ -f "$bundle" ] || fail "Es gibt keine Datei $bundle."
case "$bundle" in *-linux-"$arch".tar.gz) ;; *) fail "$bundle passt nicht zu diesem Computer (linux-$arch)." ;; esac

mkdir "$tmp/unpack"
tar -xzf "$bundle" -C "$tmp/unpack" --no-same-owner
src="$(find "$tmp/unpack" -mindepth 1 -maxdepth 1 -type d -name 'songsetcentral-server-*' | head -n 1)"
[ -n "$src" ] && [ -x "$src/pocketbase" ] || fail "$bundle ist kein Paket der Zentrale."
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
# Einstellungen der SongSetCentral-Zentrale. Nach Änderungen: systemctl restart songsetcentral
SSC_SERVE="$serve"
SSC_URL="$url"
SSC_TRUSTED_PROXY_HEADER="$proxy"
SSC_INVITE_KEY="$(random)"
SSC_BACKUP_CRON="0 3 * * *"
SSC_BACKUP_KEEP="14"
# E-Mail für vergessene Passwörter (freiwillig):
#SSC_SMTP_HOST="mail.example.org"
#SSC_SMTP_PORT="587"
#SSC_SMTP_USER="chor@example.org"
#SSC_SMTP_PASSWORD=""
#SSC_MAIL_FROM="chor@example.org"
# Links auf Impressum und Datenschutz (freiwillig):
#SSC_IMPRINT_URL="https://example.org/impressum"
#SSC_PRIVACY_URL="https://example.org/datenschutz"
T
elif [ "$mode" != lan ]; then
  echo "Die Einstellungen in $ENV bleiben, wie sie sind."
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
    echo "Zurück zur alten Version: ln -sfn $previous /opt/songsetcentral/current" >&2
    echo "Danach: songsetcentral restore <Sicherung before_update_…> (siehe: songsetcentral backups)" >&2
  fi
  fail "Die Zentrale startet nicht. Die Meldungen stehen oben."
fi

# Keep the version before this one, remove older ones.
for old in /opt/songsetcentral/songsetcentral-server-*; do
  [ "$old" = "$target" ] || [ "$old" = "$previous" ] || rm -rf "$old"
done

echo
echo "SongSetCentral-Zentrale $version läuft."
songsetcentral setup
echo "Weitere Befehle: songsetcentral help"
