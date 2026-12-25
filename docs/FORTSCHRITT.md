# Fortschritt

**Status: frei** (E0–E12 abgeschlossen am 2026-12-25; bei „in Arbeit seit …“ keine zweite Sitzung beginnen)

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
| E11 Installation | fertig | `server/test/setup_test.dart`, `bundle_test`, `image_test` (Compose-Datei unverändert, Sicherung und Wiederherstellung im Container); frische Linux-Installation, Wiederherstellung und Update in Debian 13 mit systemd: ein Befehl, 4,5 s; Windows-Skript unter PowerShell auf Linux, Mac-Skript unter Bash auf Linux; Einrichtungsseite im Browser `e11-*.png`, QR-Code zurückgelesen |
| E12 Gesamtprüfung | fertig | Zwei-Personen-Ablauf im Browser gegen das frisch gebaute Docker-Image mit unveränderter Compose-Datei; Setlisten-Konflikt `e9-9.png`, Entzug `e6-12.png`, Verlauf `e8-verlauf.png`; Echtzeit nach Entzug `server/test/realtime_test.dart` |

**Gesamtläufe am Ende:** Server 836 grün, 2 übersprungen (Update von einer veröffentlichten Vorversion, gibt es noch nicht). App 646 grün. Beide Analysen ohne Meldungen. Zufallstest (2 Geräte, zufällige Änderungen offline und online) mit 45 Startwerten grün.

In E12 gefunden und behoben: Ein Mitglied konnte Inhalt in eine endgültig gelöschte Fassung schreiben; Schriften kamen zur Laufzeit von Google; ausgewählte Chips und Reiter waren dunkel auf dunkel; Auswahlknöpfe brachen bei großer Schrift im Wort um.

**Nicht geprüft:** echte iPhones, Android-Geräte, Windows- und Mac-Rechner; automatisches https mit echter Domain; ARM-Paket auf echtem Gerät.

- App: Worktree `/opt/songsetcentral-zentrale`, Zweig `feature/eigene-zentrale`
- Server: `/opt/songsetcentral-server`, Zweig `feature/zentrale`; `main` = unveränderte Übernahme
- Voller Serverlauf: `/root/arbeit-ssc-neutral/skripte/volltest.sh <name>` (braucht `zip` aus `/root/arbeit-ssc-neutral/werkzeug`, nicht installiert)
- Letzter App-Commit: 4eb4b96; der letzte Server-Commit ist der dieses Eintrags
- Umgebung: `. /opt/toolchains/env.sh`
- Testserver: `/root/arbeit-ssc-neutral/skripte/testzentrale.sh <port> <name>` (nur 127.0.0.1), beenden mit `… <port> <name> stop`
- Browser: `/root/arbeit-ssc-neutral/skripte/browser.sh <skript.js>` (läuft als `nobody`), Helfer `lib_b.js`; ganzer Ablauf mit frischer Zentrale: `e2e.sh b_e5.js`

**Nächster Schritt:** iPhone-Test nach `docs/IPHONE-TEST.md`, gefundene Fehler beheben, dann über Merge und Veröffentlichung entscheiden.

**Offen (klein):** Installationsskript und Startdateien nur deutsch; Echtzeit nicht genutzt (Abgleich jede Minute); Chinesisch/Japanisch/Koreanisch fehlen in der Webversion; Audio, Video und Links werden nicht geteilt; eigene Lizenz für das App-Repo fehlt (nötig, bevor das Paket mit der Web-App öffentlich wird).

Bleibt liegen: Testskripte `/root/arbeit-ssc-neutral/skripte`, fertige Pakete `/root/arbeit-ssc-neutral/pakete`, `zip` in `/root/arbeit-ssc-neutral/werkzeug`, PocketBase in `/root/.cache/songsetcentral`, Testbrowser `/tmp/ssc-browser`. Es laufen keine Testdienste oder Container.
