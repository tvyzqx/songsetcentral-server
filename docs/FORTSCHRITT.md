# Fortschritt

**Status: in Arbeit seit 2026-12-25 08:00** (bei „frei“ darf eine neue Sitzung beginnen)

| Etappe | Stand | Beleg |
|---|---|---|
| E0 Übernahme setDING-Server | fertig | 737 Tests grün, 2 übersprungen (Aktualisierung von einer Vorversion, braucht alte Pakete) – `docs/belege/e0-server.txt` |
| E1 MusicXML, 10 MB, Umbenennung | fertig | `server/test/scores_test.dart`: .musicxml, .xml, .mxl byte-gleich, 10 MB, SVG/XML/ZIP ohne Noten abgelehnt |
| E2 Freigaben, Fassungen, Konfliktschutz | fertig, P1 bestanden | 823 Tests grün – `docs/belege/e2-server.txt`; `shares_test`, `versions_test` (jede Rolle × jede Einstellung), `set_conflicts_test`, `access_fields_test` |
| E3 App webfähig | fertig | Web-Bau grün; `.mxl`-Import und Noten im Browser: `docs/belege/e3-noten-im-browser.png` |
| E4 Original, Fassungen, Migration | fertig | `test/song_versions_test.dart` (alte Datenbank v3, Wechsel ohne Verlust, byte-gleich), Download im Browser byte-gleich; App-Gesamtlauf grün |

- App: Worktree `/opt/songsetcentral-zentrale`, Zweig `feature/eigene-zentrale`
- Server: `/opt/songsetcentral-server`, Zweig `feature/zentrale`; `main` = unveränderte Übernahme
- Voller Serverlauf: `/root/arbeit-ssc-neutral/skripte/volltest.sh <name>` (braucht `zip` aus `/root/arbeit-ssc-neutral/werkzeug`, nicht installiert)
- Umgebung: `. /opt/toolchains/env.sh`
- Testserver: `/root/arbeit-ssc-neutral/skripte/testzentrale.sh <port> <name>` (nur 127.0.0.1), beenden mit `… <port> <name> stop`
- Browser: `/root/arbeit-ssc-neutral/skripte/browser.sh <skript.js>` (läuft als `nobody`), Helfer `lib_b.js`

**Nächster Schritt:** E5–E7 Abgleich in der App (`lib/core/sync/`)

Aufzuräumen am Ende: `/root/arbeit-ssc-neutral/werkzeug`, `/root/.cache/songsetcentral`, `/root/.cache/setding`, `/tmp/ssc-browser`, Dienste `ssc-test-*`, `/root/arbeit-ssc-neutral/zentralen`
