# Fortschritt

**Status: in Arbeit seit 2026-12-25 08:00** (bei „frei“ darf eine neue Sitzung beginnen)

| Etappe | Stand | Beleg |
|---|---|---|
| E0 Übernahme setDING-Server | fertig | 737 Tests grün, 2 übersprungen (Aktualisierung von einer Vorversion, braucht alte Pakete) – `docs/belege/e0-server.txt` |
| E1 MusicXML, 10 MB, Umbenennung | fertig | `server/test/scores_test.dart`: .musicxml, .xml, .mxl byte-gleich, 10 MB, SVG/XML/ZIP ohne Noten abgelehnt |
| E2 Freigaben, Fassungen, Konfliktschutz | fertig, P1 bestanden | 823 Tests grün – `docs/belege/e2-server.txt`; `shares_test`, `versions_test` (jede Rolle × jede Einstellung), `set_conflicts_test`, `access_fields_test` |
| E3 App webfähig | fertig | Web-Bau grün; `.mxl`-Import und Noten im Browser: `docs/belege/e3-noten-im-browser.png` |
| E4 Original, Fassungen, Migration | fertig | `test/song_versions_test.dart` (alte Datenbank v3, Wechsel ohne Verlust, byte-gleich), Download im Browser byte-gleich; App-Gesamtlauf grün |
| E5 Verbinden, Einladen, mehrere Zentralen | fertig | `test/sync/servers_test.dart` (zwei Zentralen gleichzeitig, Ausfall, Entfernen, Zentrale aus Sicherung der anderen); Browserlauf mit zwei Konten: `docs/belege/e5-*.png` |
| E6 Stücke empfangen, Entzug, Austritt | fertig | `test/sync/songs_sync_test.dart` „receiving“ |
| E7 Stücke einstellen, ändern, Konflikt | fertig | `test/sync/songs_sync_test.dart` „adding and changing“; `e7-2.png` |
| E8 Fassungen abgleichen | fertig | `test/sync/versions_sync_test.dart`; Konflikt im Browser `e8-4.png` |
| E9 Setlisten abgleichen | fertig | `test/sync/versions_sync_test.dart` „sets“, `server/test/set_conflicts_test.dart` |
| E10 Meine Stimme | fertig | `test/voice_match_test.dart`: 59 Fälle, kein still falscher Treffer; `e10-2.png` |
| E11 Installation | in Arbeit | |

App-Gesamtlauf: 646 Tests grün. Zufallstest: Seeds 4–30 grün nach zwei Korrekturen (Fund: nicht gesendete Fassung eines gelöschten Stücks ging verloren).

- App: Worktree `/opt/songsetcentral-zentrale`, Zweig `feature/eigene-zentrale`
- Server: `/opt/songsetcentral-server`, Zweig `feature/zentrale`; `main` = unveränderte Übernahme
- Voller Serverlauf: `/root/arbeit-ssc-neutral/skripte/volltest.sh <name>` (braucht `zip` aus `/root/arbeit-ssc-neutral/werkzeug`, nicht installiert)
- Umgebung: `. /opt/toolchains/env.sh`
- Testserver: `/root/arbeit-ssc-neutral/skripte/testzentrale.sh <port> <name>` (nur 127.0.0.1), beenden mit `… <port> <name> stop`
- Browser: `/root/arbeit-ssc-neutral/skripte/browser.sh <skript.js>` (läuft als `nobody`), Helfer `lib_b.js`; ganzer Ablauf mit frischer Zentrale: `e2e.sh b_e5.js`

**Nächster Schritt:** E11 Installation (Einrichtungsseite, Compose, Linux-Skript, Windows/macOS-Paket, Backup, Anleitung)

Aufzuräumen am Ende: `/root/arbeit-ssc-neutral/werkzeug`, `/root/.cache/songsetcentral`, `/root/.cache/setding`, `/tmp/ssc-browser`, Dienste `ssc-test-*`, `/root/arbeit-ssc-neutral/zentralen`
