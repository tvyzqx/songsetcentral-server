#!/usr/bin/env bash
# Installs or updates the setDING server from a server bundle on one of the
# owner's hosts (production or staging; ADR-0014, ADR-0063 §7). Same layout as
# the self-hosting documentation ("Without Docker"):
#
#   /opt/setding/setding-server-<version>/   unpacked bundles
#   /opt/setding/current                     symlink to the one in use
#   /var/lib/setding/pb_data                 data (database, files, backups)
#   /etc/setding/setding.env                 settings (SETDING_*)
#   /etc/systemd/system/setding.service      the docs' example unit
#   /usr/local/bin/setding                   admin commands (as in the docs)
#
# Plus what only the owner's hosts get: cloudflared (the tunnel itself is
# connected by the owner), unattended security updates, SSH with keys only,
# the time zone, a backup before every update (setding-backup-now).
#
# Runs as root ON the server (directly or with sudo), started by
# tool/server/deploy.sh, which copies a setup directory with:
#   install.sh  backup-now.sh  setding.service  bundle.tar.gz
#
#   install.sh <setup-dir>
set -euo pipefail

SETUP="${1:?usage: install.sh <setup-dir>}"
OPT=/opt/setding
DATA=/var/lib/setding/pb_data
ENV_FILE=/etc/setding/setding.env
KEEP_BUNDLES=3

step() { printf '\n==> %s\n' "$*"; }
fail() { echo "install.sh: $*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || fail "must run as root (or with sudo)"
# shellcheck source=/dev/null # the server's, not in the repository
. /etc/os-release
[ "${ID:-}" = debian ] || echo "warning: tested on Debian only (found: ${PRETTY_NAME:-unknown})" >&2

# The installation from before the bundles (/opt/pocketbase, pocketbase.service)
# must not run next to this one: both listen on 127.0.0.1:8090. It is stopped
# by hand when a host is migrated (#1055).
if systemctl is-active --quiet pocketbase.service 2>/dev/null; then
  fail "the old installation (pocketbase.service) still runs on this host; stop and disable it first (docs/operations/server.md, migration)"
fi

restart=0

# --- System packages and automatic security updates -------------------------
# All package work comes first: when it fails, the running version is
# untouched. Another apt-get (unattended-upgrades, apt-daily) may hold the
# dpkg lock: wait for it instead of failing at once (#1643).
apt() { apt-get -o DPkg::Lock::Timeout=300 "$@"; }
step "System packages"
export DEBIAN_FRONTEND=noninteractive
apt update -q
apt install -y -q ca-certificates curl sqlite3 zip unzip unattended-upgrades >/dev/null
cat >/etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF

# --- cloudflared (the tunnel itself is connected by the owner, see docs) ------
step "cloudflared"
if [ ! -f /etc/apt/sources.list.d/cloudflared.list ]; then
  install -d -m 755 /usr/share/keyrings
  curl -fsSL https://pkg.cloudflare.com/cloudflare-public-v2.gpg \
    -o /usr/share/keyrings/cloudflare-public-v2.gpg
  echo 'deb [signed-by=/usr/share/keyrings/cloudflare-public-v2.gpg] https://pkg.cloudflare.com/cloudflared any main' \
    >/etc/apt/sources.list.d/cloudflared.list
  apt update -q
fi
# Not covered by unattended-upgrades (Debian's security origin only): it is
# updated here, and a running tunnel is restarted onto the new version (#1079).
before="$(cloudflared --version 2>/dev/null || true)"
apt install -y -q cloudflared >/dev/null
after="$(cloudflared --version)"
echo "$after"
if [ -n "$before" ] && [ "$before" != "$after" ] && systemctl is-active --quiet cloudflared; then
  systemctl restart cloudflared
  echo "cloudflared restarted (was: $before)"
fi

# --- Time zone ----------------------------------------------------------------
TIMEZONE="${TIMEZONE:-Europe/Zurich}"
if [ "$(timedatectl show -p Timezone --value 2>/dev/null)" != "$TIMEZONE" ]; then
  step "Time zone $TIMEZONE"
  timedatectl set-timezone "$TIMEZONE"
fi

# --- SSH: keys only ----------------------------------------------------------
# Only when the account we came in with (root, or the user behind sudo) has an
# authorized key, so the script never locks anyone out.
login_home="$(getent passwd "${SUDO_USER:-root}" | cut -d: -f6)"
if [ -s "$login_home/.ssh/authorized_keys" ] && [ -d /etc/ssh/sshd_config.d ]; then
  step "SSH hardening"
  conf=/etc/ssh/sshd_config.d/10-setding.conf
  new=$'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\n'
  if [ "$(cat "$conf" 2>/dev/null)" != "${new%$'\n'}" ]; then
    printf '%s' "$new" >"$conf"
    # Debian may start sshd through ssh.socket: a plain reload fails while no
    # sshd runs; new connections read the config anyway.
    sshd -t && systemctl try-reload-or-restart ssh
  fi
fi

# --- User, directories, settings ---------------------------------------------
step "User and directories"
id setding >/dev/null 2>&1 ||
  useradd --system --home-dir /var/lib/setding --shell /usr/sbin/nologin setding
install -d -o setding -g setding -m 750 /var/lib/setding "$DATA"
install -d -m 755 "$OPT" /etc/setding
if ! grep -q '^SETDING_INVITE_KEY=.' "$ENV_FILE" 2>/dev/null; then
  # Generated once; outside pb_data, so backups do not contain it. When a
  # host takes over existing data, its key is copied here instead (#1055).
  [ -f "$ENV_FILE" ] || install -m 640 -o root -g setding /dev/null "$ENV_FILE"
  printf '# Encrypts stored invitation tokens (generated by install.sh).\nSETDING_INVITE_KEY=%s\n' \
    "$(head -c 32 /dev/urandom | base64 | tr -d '/+=')" >>"$ENV_FILE"
  echo "SETDING_INVITE_KEY added to $ENV_FILE"
  restart=1
fi
if ! grep -q '^SETDING_SETTINGS_KEY=.' "$ENV_FILE"; then
  # Encrypts PocketBase's stored settings (the SMTP password among them,
  # issue #1621): exactly 32 characters. Outside pb_data like the invite key;
  # an existing installation is encrypted at its next start. A host that
  # takes over existing data gets the old host's key instead.
  printf '# Encrypts the stored server settings (generated by install.sh); keep it with the backups.\nSETDING_SETTINGS_KEY=%s\n' \
    "$(head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n')" >>"$ENV_FILE"
  echo "SETDING_SETTINGS_KEY added to $ENV_FILE"
  restart=1
fi
if ! grep -q '^SETDING_TRUSTED_PROXY_HEADER=' "$ENV_FILE"; then
  # The owner's hosts are behind a Cloudflare tunnel: without it, all clients
  # share one rate-limit bucket (#1195).
  printf '# Client IP header of the Cloudflare tunnel (per-IP rate limits).\nSETDING_TRUSTED_PROXY_HEADER=CF-Connecting-IP\n' >>"$ENV_FILE"
  echo "SETDING_TRUSTED_PROXY_HEADER added to $ENV_FILE"
  restart=1
fi

# --- Admin commands ------------------------------------------------------------
install -m 755 "$SETUP/backup-now.sh" /usr/local/bin/setding-backup-now
cat >/usr/local/bin/setding.new <<'EOF'
#!/bin/sh
# setDING admin commands (pocketbase … on the installed data), as in the
# self-hosting documentation; installed by tool/server/install.sh.
# The key of the encrypted settings, as the service has it.
SETDING_SETTINGS_KEY="$(sed -n 's/^SETDING_SETTINGS_KEY=//p' /etc/setding/setding.env)"
export SETDING_SETTINGS_KEY
cd / && exec runuser -u setding -- /opt/setding/current/pocketbase "$@" \
  --encryptionEnv=SETDING_SETTINGS_KEY \
  --dir=/var/lib/setding/pb_data \
  --hooksDir=/opt/setding/current/pb_hooks \
  --migrationsDir=/opt/setding/current/pb_migrations
EOF
chmod 755 /usr/local/bin/setding.new
mv /usr/local/bin/setding.new /usr/local/bin/setding

# --- Bundle --------------------------------------------------------------------
step "Bundle"
bundle="$SETUP/bundle.tar.gz"
version="$(tar -xzOf "$bundle" --wildcards '*/VERSION')"
dir="$OPT/setding-server-$version"
current="$(readlink -f "$OPT/current" 2>/dev/null || true)"
unpacked="$(mktemp -d "$OPT/.unpack.XXXXXX")"
tar -xzf "$bundle" -C "$unpacked"
if [ -d "$dir" ] && diff -r -q "$unpacked/setding-server-$version" "$dir" >/dev/null 2>&1; then
  echo "setDING $version is already unpacked"
  rm -rf "$unpacked"
else
  rm -rf "$dir"
  mv "$unpacked/setding-server-$version" "$dir"
  rm -rf "$unpacked"
  echo "unpacked setDING $version"
  [ "$current" != "$dir" ] || restart=1
fi
if [ "$current" != "$dir" ]; then
  if [ -n "$current" ] && [ -f "$DATA/data.db" ]; then
    # A consistent backup before every update, restorable from the admin UI.
    old="$(cat "$current/VERSION" 2>/dev/null || echo unknown)"
    /usr/local/bin/setding-backup-now "pre-update-$old"
  fi
  ln -sfn "$dir" "$OPT/current"
  echo "current -> setding-server-$version"
  restart=1
fi

# --- systemd unit (the docs' example) -----------------------------------------
step "systemd unit"
if ! cmp -s "$SETUP/setding.service" /etc/systemd/system/setding.service; then
  install -m 644 "$SETUP/setding.service" /etc/systemd/system/setding.service
  echo "setding.service updated"
  restart=1
fi
systemctl daemon-reload
systemctl enable setding.service >/dev/null
if [ "$restart" -eq 1 ] || ! systemctl is-active --quiet setding.service; then
  systemctl restart setding.service
fi

# --- Old bundles -----------------------------------------------------------------
# Keep the newest few next to the current one, for a quick rollback.
mapfile -t old < <(find "$OPT" -mindepth 1 -maxdepth 1 -type d -name 'setding-server-*' \
  ! -path "$dir" -printf '%T@ %p\n' | sort -rn | tail -n +"$KEEP_BUNDLES" | cut -d' ' -f2-)
for d in "${old[@]}"; do rm -rf "$d" && echo "removed $(basename "$d")"; done

# --- Health check --------------------------------------------------------------
step "Health check"
for _ in $(seq 1 30); do
  /usr/local/bin/setding healthcheck >/dev/null 2>&1 && break
  sleep 1
done
/usr/local/bin/setding healthcheck >/dev/null 2>&1 ||
  fail "setDING does not answer; see: journalctl -u setding"
echo "setDING $version is up on 127.0.0.1:8090"
if systemctl is-active --quiet cloudflared; then
  echo "Cloudflare tunnel: running"
else
  echo "Cloudflare tunnel: not connected yet (run 'cloudflared service install <TOKEN>', see docs/operations/server.md)"
fi
