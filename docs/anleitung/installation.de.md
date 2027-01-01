# Eine eigene Zentrale einrichten

[In English](installation.en.md) · [En español](installation.es.md) · [En français](installation.fr.md) · [In italiano](installation.it.md) · [Betrieb](betrieb.de.md) · [Umzug](umzug.de.md) · [Notfall](notfall.de.md)

Die Zentrale verbindet die Songvelope-Apps deiner Band, deines Chors oder deines Vereins. Sie läuft auf
deinem eigenen Computer oder Server. Die App funktioniert auch ganz ohne sie; du brauchst sie nur zum Teilen.

## 1. Welcher Weg passt?

| Du hast … | Nimm | Gut für |
|---|---|---|
| ein Synology-, QNAP- oder anderes NAS, oder schon Docker | [Docker](#docker) | dauerhaft |
| einen Linux-Rechner, Raspberry Pi (64 Bit) oder gemieteten Server | [Linux](#linux) | dauerhaft |
| nur deinen Mac oder Windows-PC | [Mac](#mac) / [Windows](#windows) | ausprobieren, kleine Gruppe |

Der Computer muss laufen, damit die anderen abgleichen können. Ist er aus, arbeiten alle Apps weiter und holen
den Abgleich später nach. Platz: etwa 100 MB und eure Noten. Arbeitsspeicher: 256 MB reichen für kleine Gruppen.

## 2. Woher sollen die anderen sie erreichen?

| Weg | Was du brauchst | Ergebnis |
|---|---|---|
| **Nur im eigenen WLAN** | nichts | `http://192.168.…:8090`. Unterwegs geht der Abgleich nicht; er läuft, sobald alle wieder im WLAN sind. Ohne https kann im selben WLAN jemand mitlesen. |
| **Eigene Domain** | Domain, die auf den Computer zeigt, und offene Ports 80 und 443 | `https://chor.example.org`. Das Zertifikat kommt automatisch. |
| **Tunnel** (z. B. Cloudflare Tunnel) | Konto beim Anbieter und Domain | https ohne offene Ports. Der Anbieter kann die Daten technisch mitlesen. |
| **Privates Netz** (z. B. Tailscale) | App des Anbieters auf jedem Gerät | überall erreichbar, nichts steht offen im Internet |

Öffne Port 8090 **nie** direkt ins Internet: Passwörter gingen dann unverschlüsselt übertragen. Die App weigert
sich deshalb, eine öffentliche Adresse ohne https zu benutzen.

## 3. Installieren

### Docker

1. Lege einen Ordner an und speichere [`docker-compose.yml`](../../install/docker-compose.yml) und
   [`zentrale.sh`](../../install/zentrale.sh) hinein (für ein NAS: [diese Compose-Datei](../../install/beispiele/nas/docker-compose.yml)).
2. Starte: `docker compose up -d`
3. Zeige den Einmal-Code: `docker compose logs songsetcentral`

Mit eigener Domain nimm stattdessen [`docker-compose.https.yml`](../../install/docker-compose.https.yml):

```bash
echo "SSC_DOMAIN=chor.example.org" > .env
docker compose -f docker-compose.https.yml up -d
```

### Linux

Ein Befehl (Debian, Ubuntu, Raspberry Pi OS 64 Bit, Fedora und andere mit systemd):

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash
```

Mit eigener Domain und automatischem https:

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash -s -- --domain chor.example.org
```

Steht schon ein Webserver davor, nimm `--proxy` (siehe [Reverse-Proxy](#reverse-proxy-oder-tunnel)). Am Ende
zeigt das Skript Adresse und Einmal-Code; später zeigt sie `sudo songsetcentral setup`.
Das Skript spricht Deutsch auf einem deutschen System, sonst Englisch. Was die Zentrale selbst sagt (`diagnose`,
`check`), gibt es auch auf Spanisch, Französisch und Italienisch. `SSC_LANG=de` legt die Sprache fest.

### Mac

1. Lade `songsetcentral-server-…-macos-arm64.tar.gz` (ältere Macs mit Intel: `amd64`) und öffne die Datei.
2. Doppelklicke `Songvelope starten.command`. macOS blockiert das beim ersten Mal, weil das Programm nicht
   bei Apple angemeldet ist: Öffne **Systemeinstellungen → Datenschutz & Sicherheit** und klicke auf **Dennoch öffnen**.
3. Ein Fenster zeigt Adresse und Einmal-Code, und der Browser öffnet die Einrichtung.

Die Zentrale läuft, solange das Fenster offen ist.

### Windows

1. Lade `songsetcentral-server-…-windows-amd64.zip`, klicke mit rechts darauf und wähle **Alle extrahieren**.
2. Doppelklicke `Songvelope starten.bat`. Warnt Windows vor einer unbekannten App, klicke auf **Weitere
   Informationen → Trotzdem ausführen**. Erlaube in der Firewall-Frage **private Netzwerke**.
3. Ein Fenster zeigt Adresse und Einmal-Code, und der Browser öffnet die Einrichtung.

Die Zentrale läuft, solange das Fenster offen ist.

## 4. Einrichten

1. Öffne die gezeigte Adresse, zum Beispiel `http://192.168.1.20:8090/setup`.
2. Gib den Einmal-Code ein, dann den Namen eurer Organisation, die erste Gruppe und dein Konto.
3. Schicke den Einladungslink an die anderen oder zeige ihnen den QR-Code.

![Die Einrichtungsseite](bilder/setup-de.png)

Verbinde deine eigene App unter **Einstellungen → Zentrale verbinden** (bis App 0.1.17: **Gruppen → +**) mit derselben Adresse und deinem Konto.

Im eigenen WLAN: Gib dem Computer im Router eine feste Adresse. Ändert sie sich trotzdem, passt du sie mit dem
Befehl `address` an (siehe unten); die anderen verbinden ihre App dann mit der neuen Adresse.

## 5. Sichern und zurückspielen

Jede Nacht um 3 Uhr entsteht eine Sicherung mit allen Daten und Dateien, die letzten 14 bleiben. Läuft der
Computer nachts nicht, sichere von Hand. Vor jedem Update sichert die Zentrale von selbst.

**Richte eine zweite Kopie auf einem anderen Gerät ein.** Geht der Computer kaputt, sind sonst auch die Sicherungen weg.
Mit `SSC_BACKUP_DIR` (Ordner) oder `SSC_BACKUP_S3_…` (Online-Speicher) macht die Zentrale das selbst, verschlüsselt: siehe
[Betrieb](betrieb.de.md#sicherungen). Eine Sicherung enthält alle Noten und Konten, bewahre sie sicher auf.

| | Jetzt sichern | Zurückspielen | Ordner `backups` in |
|---|---|---|---|
| Linux | `sudo songsetcentral backup` | `sudo songsetcentral restore NAME` | `/var/lib/songsetcentral/pb_data` |
| Docker | `./zentrale.sh backup` | `./zentrale.sh restore NAME` | Volume `data`, herausholen: `docker compose cp songsetcentral:/songsetcentral/pb_data/backups .` |
| Mac (Terminal, im Ordner der Zentrale) | `"./Songvelope starten.command" backup` | Zentrale beenden, dann `"./Songvelope starten.command" restore NAME` | `~/Library/Application Support/SongSetCentral-Zentrale/pb_data` |
| Windows | `"Songvelope starten.bat" backup` | Zentrale beenden, dann `Sicherung zurueckspielen.bat` | `%LOCALAPPDATA%\SongSetCentral-Zentrale\pb_data` |

Umzug auf einen neuen Computer: [eigene Anleitung](umzug.de.md). Wenn etwas kaputt ist: [Notfall](notfall.de.md).

## 6. Aktualisieren

- **Linux:** `sudo songsetcentral update`
- **Docker:** `./zentrale.sh update`
- **Mac, Windows:** neues Paket laden, alte Zentrale beenden, neue starten. Die Daten liegen getrennt und bleiben.

Geht etwas schief, bringt `sudo songsetcentral rollback` oder `./zentrale.sh rollback` die alte Version samt Daten zurück.
Mac und Windows: die Sicherung `before_update_…` zurückspielen, dann das alte Paket starten.

## 7. Einstellungen

Linux: `/etc/songsetcentral/songsetcentral.env`, danach `sudo systemctl restart songsetcentral`. Docker: Datei
`.env` neben der Compose-Datei, danach `docker compose up -d`. Mac und Windows: Datei `settings.env` im Datenordner.

| Einstellung | Bedeutung | Standard |
|---|---|---|
| `SSC_URL` | öffentliche Adresse für Einladungslinks | aus der Einrichtung |
| `SSC_SMTP_HOST`, `SSC_SMTP_PORT`, `SSC_SMTP_USER`, `SSC_SMTP_PASSWORD`, `SSC_MAIL_FROM` | E-Mail-Postfach zum Versenden; einfacher geht es unter `/operator` → Betrieb. Steht es hier, gilt nur das | aus |
| `SSC_EMAIL_VERIFICATION` | Leer: Neue Konten bestätigen ihre Adresse per Link, sobald ein Postfach eingetragen ist, abschaltbar unter `/operator` → Regeln. `off`: nie. `required`: auch alle bestehenden Konten | leer |
| `SSC_IMPRINT_URL`, `SSC_PRIVACY_URL`, `SSC_TERMS_URL` | Adressen deines Impressums, deiner Datenschutzerklärung und deiner Nutzungsbedingungen, falls du die Texte nicht unter `/operator` hinterlegst | aus |
| `SSC_REGISTRATION` | `invite_only`: Konto nur mit Einladung. `open`: jeder darf eines anlegen | `invite_only` |
| `SSC_ORG_STORAGE_LIMIT_MB` | Speicher je Organisation, `off` ohne Grenze | `1024` |
| `SSC_BACKUP_CRON`, `SSC_BACKUP_KEEP` | Zeitpunkt und Anzahl der Sicherungen, `off` schaltet sie ab | `0 3 * * *`, `14` |
| `SSC_TRUSTED_PROXY_HEADER` | Kopfzeile, in der dein Proxy die Adresse der Besucher nennt | `none` |
| `SSC_BACKUP_DIR`, `SSC_BACKUP_S3_…` und andere | zweite Kopie, Probe, Protokoll: siehe [Betrieb](betrieb.de.md#einstellungen-für-den-betrieb) | aus |
| `SSC_LOG_DAYS` | so viele Tage bleiben Zugriffsprotokolle mit IP-Adressen | `7` |

Bei Docker reicht die Compose-Datei nur die Einstellungen weiter, die in ihr stehen. Ergänze weitere dort unter
`environment`. Das Mailpasswort liegt unverschlüsselt in der Datenbank und in den Sicherungen. `SSC_SETTINGS_KEY`
(genau 32 Zeichen) verschlüsselt es; **ohne diesen Schlüssel lässt sich eine Sicherung dann nicht mehr
zurückspielen.** Bewahre ihn getrennt auf.

## Reverse-Proxy oder Tunnel

Die Zentrale hört dann nur auf `127.0.0.1:8090` (Linux: `--proxy`, Docker: `SSC_LISTEN=127.0.0.1`). Der Proxy muss
https anbieten, Dateien bis 25 MB durchlassen und die Adresse der Besucher selbst setzen.

Fertige Beispiele mit Docker, jeweils alles in einem Ordner: [Caddy](../../install/beispiele/caddy) (am einfachsten, https von
selbst), [nginx](../../install/beispiele/nginx) (mit eigenem Zertifikat), [Traefik](../../install/beispiele/traefik).
Ob alles stimmt, prüft danach der Befehl `diagnose`. Für einen vorhandenen Proxy:

```text
# Caddyfile, dazu SSC_TRUSTED_PROXY_HEADER=X-Forwarded-For
chor.example.org {
	reverse_proxy 127.0.0.1:8090
}
```

```nginx
# nginx, dazu SSC_TRUSTED_PROXY_HEADER=X-Real-IP
location / {
    proxy_pass http://127.0.0.1:8090;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    client_max_body_size 25m;
    proxy_buffering off;          # Änderungen kommen sofort an
    proxy_read_timeout 360s;
}
```

Cloudflare Tunnel: Ziel `http://127.0.0.1:8090`, dazu `SSC_TRUSTED_PROXY_HEADER=CF-Connecting-IP`. Trage in der
Einrichtung die öffentliche Adresse `https://…` ein.

## Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Andere Geräte erreichen die Adresse nicht | Gleiches WLAN (kein Gast-WLAN)? Firewall des Computers: Port 8090 im privaten Netz erlauben. iPhone: **Einstellungen → Apps → Songvelope → Lokales Netzwerk** einschalten. |
| Einladungslink beginnt mit `127.0.0.1` | Bei der Einrichtung stand die falsche Adresse. Linux: `sudo songsetcentral address http://192.168.1.20:8090`. Docker: `SSC_URL` setzen. Mac/Windows: `… address http://…` und neu starten. |
| Code verlegt | Er steht bei jedem Start im Protokoll, bis die Zentrale eingerichtet ist. |
| Passwort vergessen, kein E-Mail-Versand | `sudo songsetcentral password-link ADRESSE` oder `./zentrale.sh password-link ADRESSE` zeigt einen Link, mit dem die Person ein neues Passwort festlegt. |
| Etwas anderes stimmt nicht | `sudo songsetcentral diagnose` oder `./zentrale.sh diagnose` prüft alles und sagt, was zu tun ist. |
| Zertifikat kommt nicht | Zeigt die Domain auf den Computer? Sind Port 80 und 443 im Router weitergeleitet? |

## Noten und Rechte

Teile nur Noten, die ihr teilen dürft: gemeinfreie Musik, eigene Arrangements oder Noten mit Erlaubnis. Wer die
Zentrale betreibt, ist für die Inhalte und die persönlichen Daten der Mitglieder verantwortlich. Lies die
[Hinweise für Betreiber](rechtliches.de.md), bevor andere mitmachen.
