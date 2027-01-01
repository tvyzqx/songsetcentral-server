# Set up your own server

[Auf Deutsch](installation.de.md) · [En español](installation.es.md) · [En français](installation.fr.md) · [In italiano](installation.it.md) · [Running it](betrieb.en.md) · [Moving](umzug.en.md) · [Emergency](notfall.en.md)

The server connects the Songvelope apps of your band, choir or club. It runs on your own computer or server.
The app also works entirely without it; you only need it for sharing.

## 1. Which way fits?

| You have … | Use | Good for |
|---|---|---|
| a Synology, QNAP or other NAS, or Docker already | [Docker](#docker) | permanent use |
| a Linux computer, a 64-bit Raspberry Pi or a rented server | [Linux](#linux) | permanent use |
| only your Mac or Windows PC | [Mac](#mac) / [Windows](#windows) | trying it, a small group |

The computer has to run for the others to sync. While it is off, all apps keep working and catch up later. Space:
about 100 MB plus your scores. Memory: 256 MB are enough for small groups.

## 2. From where should the others reach it?

| Way | What you need | Result |
|---|---|---|
| **Only in your own Wi-Fi** | nothing | `http://192.168.…:8090`. No sync on the road; it runs as soon as everybody is back in the Wi-Fi. Without https, somebody in the same Wi-Fi can read along. |
| **Your own domain** | a domain that points to the computer, and open ports 80 and 443 | `https://choir.example.org`. The certificate comes automatically. |
| **Tunnel** (e.g. Cloudflare Tunnel) | an account with the provider and a domain | https without open ports. The provider can technically read the data. |
| **Private network** (e.g. Tailscale) | the provider's app on every device | reachable everywhere, nothing is open to the internet |

**Never** open port 8090 directly to the internet: passwords would be sent unencrypted. This is why the app refuses
a public address without https.

## 3. Install

### Docker

1. Create a folder and save [`docker-compose.yml`](../../install/docker-compose.yml) and
   [`zentrale.sh`](../../install/zentrale.sh) in it (for a NAS: [this compose file](../../install/beispiele/nas/docker-compose.yml)).
2. Start: `docker compose up -d`
3. Show the one-time code: `docker compose logs songsetcentral`

With your own domain, use [`docker-compose.https.yml`](../../install/docker-compose.https.yml) instead:

```bash
echo "SSC_DOMAIN=choir.example.org" > .env
docker compose -f docker-compose.https.yml up -d
```

### Linux

One command (Debian, Ubuntu, 64-bit Raspberry Pi OS, Fedora and others with systemd):

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash
```

With your own domain and automatic https:

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash -s -- --domain choir.example.org
```

If a web server is in front already, use `--proxy` (see [Reverse proxy](#reverse-proxy-or-tunnel)). At the end the
script shows the address and the one-time code; `sudo songsetcentral setup` shows them again. The script speaks
German on a German system and English everywhere else. What the server itself says (`diagnose`, `check`) is also
available in Spanish, French and Italian. `SSC_LANG=en` chooses the language.

### Mac

1. Download `songsetcentral-server-…-macos-arm64.tar.gz` (older Macs with Intel: `amd64`) and open the file.
2. Double-click `Start Songvelope.command`. macOS blocks it the first time because the program is not registered
   with Apple: open **System Settings → Privacy & Security** and click **Open Anyway**.
3. A window shows the address and the one-time code, and the browser opens the setup.

The server runs as long as the window is open.

### Windows

1. Download `songsetcentral-server-…-windows-amd64.zip`, right-click it and choose **Extract All**.
2. Double-click `Start Songvelope.bat`. If Windows warns about an unknown app, click **More info → Run anyway**.
   Allow **private networks** when the firewall asks.
3. A window shows the address and the one-time code, and the browser opens the setup.

The server runs as long as the window is open.

## 4. Set up

1. Open the address shown, for example `http://192.168.1.20:8090/setup`.
2. Enter the one-time code, then the name of your organization, the first group and your account.
3. Send the invitation link to the others or show them the QR code.

![The setup page](bilder/setup-en.png)

Connect your own app under **Settings → Connect a server** (up to app 0.1.17: **Groups → +**) with the same address and your account.

In your own Wi-Fi: give the computer a fixed address in the router. If it changes anyway, set the new one with the
`address` command (see below); the others then connect their app to the new address.

## 5. Back up and restore

Every night at 3:00 a backup with all data and files is made, the last 14 are kept. If the computer is off at night,
back up by hand. Before every update the server makes a backup by itself.

**Set up a second copy on another device.** If the computer breaks, the backups are lost with it otherwise. With
`SSC_BACKUP_DIR` (folder) or `SSC_BACKUP_S3_…` (online storage) the server does it by itself, encrypted: see
[Running the server](betrieb.en.md#backups). A backup contains all scores and accounts, so keep it safe.

| | Back up now | Restore | `backups` folder in |
|---|---|---|---|
| Linux | `sudo songsetcentral backup` | `sudo songsetcentral restore NAME` | `/var/lib/songsetcentral/pb_data` |
| Docker | `./zentrale.sh backup` | `./zentrale.sh restore NAME` | volume `data`, copy it out: `docker compose cp songsetcentral:/songsetcentral/pb_data/backups .` |
| Mac (Terminal, in the server's folder) | `"./Start Songvelope.command" backup` | stop the server, then `"./Start Songvelope.command" restore NAME` | `~/Library/Application Support/SongSetCentral-Zentrale/pb_data` |
| Windows | `"Start Songvelope.bat" backup` | stop the server, then `Restore backup.bat` | `%LOCALAPPDATA%\SongSetCentral-Zentrale\pb_data` |

Moving to a new computer: [its own guide](umzug.en.md). If something is broken: [Emergency](notfall.en.md).

## 6. Update

- **Linux:** `sudo songsetcentral update`
- **Docker:** `./zentrale.sh update`
- **Mac, Windows:** download the new package, stop the old server, start the new one. The data is kept separately.

If something goes wrong, `sudo songsetcentral rollback` or `./zentrale.sh rollback` brings the old version back with its data.
Mac and Windows: restore the backup `before_update_…`, then start the old package.

## 7. Settings

Linux: `/etc/songsetcentral/songsetcentral.env`, then `sudo systemctl restart songsetcentral`. Docker: a file `.env`
next to the compose file, then `docker compose up -d`. Mac and Windows: a file `settings.env` in the data folder.

| Setting | Meaning | Default |
|---|---|---|
| `SSC_URL` | public address for invitation links | from the setup |
| `SSC_SMTP_HOST`, `SSC_SMTP_PORT`, `SSC_SMTP_USER`, `SSC_SMTP_PASSWORD`, `SSC_MAIL_FROM` | mailbox for sending; easier at `/operator` → Operation. If it is set here, only this counts | off |
| `SSC_EMAIL_VERIFICATION` | Empty: new accounts confirm their address through a link as soon as there is a mailbox; can be turned off at `/operator` → Rules. `off`: never. `required`: all existing accounts, too | empty |
| `SSC_IMPRINT_URL`, `SSC_PRIVACY_URL`, `SSC_TERMS_URL` | addresses of your legal notice, privacy policy and terms of use, if you do not write the texts at `/operator` | off |
| `SSC_REGISTRATION` | `invite_only`: an account needs an invitation. `open`: anybody may create one | `invite_only` |
| `SSC_ORG_STORAGE_LIMIT_MB` | storage per organization, `off` for no limit | `1024` |
| `SSC_BACKUP_CRON`, `SSC_BACKUP_KEEP` | time and number of the backups, `off` turns them off | `0 3 * * *`, `14` |
| `SSC_TRUSTED_PROXY_HEADER` | the header your proxy names the visitors' address in | `none` |
| `SSC_BACKUP_DIR`, `SSC_BACKUP_S3_…` and others | second copy, trial, log: see [Running the server](betrieb.en.md#settings-for-running-the-server) | off |
| `SSC_LOG_DAYS` | access logs with IP addresses are kept this many days | `7` |

With Docker, the compose file only passes on the settings it lists. Add others there under `environment`. The mail
password is stored unencrypted in the database and the backups. `SSC_SETTINGS_KEY` (exactly 32 characters) encrypts
it; **without this key a backup can then no longer be restored.** Keep it in a separate place.

## Reverse proxy or tunnel

The server then only listens on `127.0.0.1:8090` (Linux: `--proxy`, Docker: `SSC_LISTEN=127.0.0.1`). The proxy has to
offer https, let files of up to 25 MB pass and set the visitors' address itself.

Ready-made examples with Docker, each complete in one folder: [Caddy](../../install/beispiele/caddy) (the easiest, https by
itself), [nginx](../../install/beispiele/nginx) (with your own certificate), [Traefik](../../install/beispiele/traefik).
The command `diagnose` checks afterwards whether everything is right. For a proxy you have already:

```text
# Caddyfile, with SSC_TRUSTED_PROXY_HEADER=X-Forwarded-For
choir.example.org {
	reverse_proxy 127.0.0.1:8090
}
```

```nginx
# nginx, with SSC_TRUSTED_PROXY_HEADER=X-Real-IP
location / {
    proxy_pass http://127.0.0.1:8090;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    client_max_body_size 25m;
    proxy_buffering off;          # changes arrive at once
    proxy_read_timeout 360s;
}
```

Cloudflare Tunnel: target `http://127.0.0.1:8090`, with `SSC_TRUSTED_PROXY_HEADER=CF-Connecting-IP`. Enter the public
address `https://…` in the setup.

## If something does not work

| Problem | Solution |
|---|---|
| Other devices do not reach the address | Same Wi-Fi (not the guest Wi-Fi)? Firewall of the computer: allow port 8090 in the private network. iPhone: turn on **Settings → Apps → Songvelope → Local Network**. |
| The invitation link starts with `127.0.0.1` | The wrong address was entered in the setup. Linux: `sudo songsetcentral address http://192.168.1.20:8090`. Docker: set `SSC_URL`. Mac/Windows: `… address http://…` and restart. |
| Lost the code | It is in the log at every start until the server is set up. |
| Forgot the password, no mail | `sudo songsetcentral password-link ADDRESS` or `./zentrale.sh password-link ADDRESS` shows a link with which the person sets a new password. |
| Something else is wrong | `sudo songsetcentral diagnose` or `./zentrale.sh diagnose` checks everything and says what to do. |
| No certificate | Does the domain point to the computer? Are ports 80 and 443 forwarded in the router? |

## Scores and copyright

Only share scores you may share: music in the public domain, your own arrangements or scores with permission.
Whoever runs the server is responsible for its contents and for the members' personal data. Read the
[notes for operators](rechtliches.en.md) before others join.
