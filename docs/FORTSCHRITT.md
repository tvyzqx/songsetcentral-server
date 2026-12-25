# Fortschritt

**Status: in Arbeit seit 2026-12-25 21:20** (langer Lauf für 0.1.4: Ansichten, Gemeinsam arbeiten, Alltag; bei „in Arbeit seit …“ keine zweite Sitzung beginnen)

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

- App: `main`, Repo öffentlich, Lizenz MIT mit Commons Clause. Worktree `/opt/songsetcentral-zentrale` (losgelöst auf `origin/main`); neue Arbeit auf einem neuen Zweig
- Server: `main`, Repo öffentlich, Version 0.1.3 veröffentlicht (2026-12-25). Image baut `.github/workflows/image.yml` beim Veröffentlichen
- Zweig `feature/rechtslinks` in **beiden** Repos (2026-12-25, inzwischen in `main`, für 0.1.1): Links auf Impressum und Datenschutz über `SSC_IMPRINT_URL` und `SSC_PRIVACY_URL`, sichtbar bei Anmeldung, unter Profil, auf Einrichtungs-, Einladungs- und Passwortseite. Gesamtläufe: App 658 grün, Server 839 grün und 2 übersprungen; im Browser bei Desktop- und Handybreite geprüft (`b_recht.js`, `b_recht2.js`)
- Geprüft für 0.1.1: Server 839 grün; Aktualisierung von 0.1.0 mit Daten als Paket und als Image grün (`upgrade_test`, die zwei sonst übersprungenen Tests; Umgebungsvariablen `SSC_TEST_PREVIOUS_BUNDLE`, `SSC_TEST_BUNDLE`, `SSC_TEST_PREVIOUS_IMAGE`, `SSC_TEST_IMAGE`); alle Seiten im Browser mit `design.sh` ohne Fehler; App-Code seit dem Lauf mit 681 Tests unverändert
- Zuvor geprüft (0.1.0): App 653 Tests grün, Server 836 grün und 2 übersprungen, Zwei-Personen-Ablauf und PDF-Ansicht im Browser gegen das fertige Image
- Live: https://ssc.t-velope.cc (Zentrale mit Web-App, Version 0.1.3, Impressum und Datenschutz verlinkt), Compose in `/opt/ssc-zentrale`, Daten in `/var/lib/ssc-zentrale`. Aktualisieren: Image der neuen Version in der Compose-Datei eintragen, `docker compose up -d`; vorher sichert die Zentrale selbst. **Solange das Image in ghcr.io privat ist**, kann der VPS es nicht laden: vor dem Stoppen lokal aus dem Release-Paket bauen (`BUNDLE=… IMAGE=ghcr.io/tvyzqx/songsetcentral-server:<version> tool/server-dist/build-image.sh`), dann `docker compose up -d --pull never`
- Voller Serverlauf: `/root/arbeit-ssc-neutral/skripte/volltest.sh <name>` (braucht `zip` aus `/root/arbeit-ssc-neutral/werkzeug`, nicht installiert)
- Vor dem Merge geprüft: App 4eb4b96 mit 646 Tests grün; Server seit dem Gesamtlauf nur Dokumente geändert, nicht erneut gelaufen
- Umgebung: `. /opt/toolchains/env.sh`
- Testserver: `/root/arbeit-ssc-neutral/skripte/testzentrale.sh <port> <name>` (nur 127.0.0.1), beenden mit `… <port> <name> stop`
- Browser: `/root/arbeit-ssc-neutral/skripte/browser.sh <skript.js>` (läuft als `nobody`), Helfer `lib_b.js`; ganzer Ablauf mit frischer Zentrale: `e2e.sh b_e5.js`

**Nächster Schritt:** Zentrale unter https://ssc.t-velope.cc/setup einrichten, Xcode-Cloud-Workflow in Xcode anlegen (App-Eintrag und App-ID gibt es, `ios/ci_scripts/ci_post_clone.sh` liegt bereit, noch kein Lauf), dann iPhone-Test nach `docs/IPHONE-TEST.md`.

Nachgeprüft am 2026-12-25: Zentrale noch nicht eingerichtet (0 Benutzer), Image in ghcr.io noch nicht öffentlich, bei Apple kein Xcode-Cloud-Produkt und kein Build. Den ersten Workflow kann nur Xcode anlegen, nicht die Schnittstelle.

**Danach, der Reihe nach:**

1. „Passwort vergessen“ auf der Live-Zentrale mit dem eigenen Konto testen. Der Versand ist eingerichtet (eigenes Postfach, Port 465), aber es ging noch keine E-Mail hinaus.
2. Geänderte Datenschutzerklärung freigeben (Entwurf `docs/entwuerfe/datenschutz-0.1.3.md`): Die veröffentlichte Fassung nennt für „Konto löschen“ noch den Weg per E-Mail.

Erledigt am 2026-12-25: Datenschutzerklärung (de/en) freigegeben und veröffentlicht, feste Adresse https://t-velope.cc/songsetcentral/privacy/ (leitet nach Browsersprache weiter; Quelle im Homepage-Repo `src/pages/[lang]/songsetcentral/privacy.astro`); 0.1.1 veröffentlicht und live.

**Logo und Designdetails (2026-12-25 abends, 0.1.2 veröffentlicht und live):** Logo von Thomas als App-Symbol, Startbild, Browser-Symbol und in der App; Einrichtungs-, Einladungs- und Passwortseite im neuen Design (`server/pb_hooks/lib/page.js`, `setup/setup.css`); Wochendiagramm, Textgröße im Reader, „Öffnen“-Knöpfe. App 681 und Server 839 Tests grün, Browserlauf `design.sh` ohne Fehler; Aktualisierung von 0.1.1 mit Daten als Paket und Image grün. Zum Bauen erst das Tag lokal setzen, sonst heißen die Pakete „dev“.

**Langer Lauf (2026-12-25 abends, 0.1.3 veröffentlicht und live):** alle 14 Themen fertig.

| Nr. | Thema | Geprüft |
|---|---|---|
| 1 | „Konto löschen“, auch als einziger Admin | `test/sync/delete_account_test.dart`, `delete_account_screen_test.dart`, Browser mit zwei Personen (`b_t1.js`) |
| 2 | Zurück durch Wischen (iPhone), Rückfrage bei ungespeicherten Eingaben | `swipe_back_test.dart` auf 17 Seiten; **nicht auf einem echten Gerät** |
| 3 | Setlisten anpinnen und archivieren | Server als Mitglied, Fremder und Gast; Abgleich auch gegen Zentrale 0.1.2; Browser (`b_t3.js`) |
| 4 | Pausen und Ansagen | Abgleich, Laufzeit, Bühne; Browser (`b_t4.js`) |
| 5 | Zieltempo je Übeliste-Eintrag | `studio_design_test.dart` |
| 6 | Mehrere Dateien importieren | `import_queue_test.dart`, Browser (`b_t7.js`) |
| 7 | PDF als Reiter | `song_pdf_tab_test.dart`, Browser (`b_t7.js`) |
| 8 | Installation de/en | `install_language_test.dart`; Debian 13 mit systemd: 0.1.2 installiert, auf 0.1.3 aktualisiert, gesichert, zurückgespielt; `zentrale.ps1` unter PowerShell auf Linux; Mac-Datei unter Bash |
| 9 | Chinesisch, Japanisch, Koreanisch im Browser | Browser (`b_t10.js`): nur gebrauchte Teile geladen, keine fremden Server |
| 10 | Echtzeit | `test/sync/live_test.dart`, `live_line_test.dart`, auch unter Last; Browser: rund 4 s bis zum anderen Gerät. Live hält Cloudflare die Leitung etwa 2 Minuten, dann öffnet die App sie neu |
| 11 | Drei App-Symbole mit Startbild | `docs/entwuerfe/symbol` im App-Repo, nichts eingebaut |
| 12 | App-Store-Texte und Bilder de/en | `docs/entwuerfe/appstore` im App-Repo, Längen geprüft |
| 13 | GitHub Actions auf Node 24 | Image-Bau für 0.1.3 ohne Warnung |
| 14 | Stift-Anmerkungen, nur auf dem Gerät | `ink_test.dart`, Browser (`b_t14.js`); **Apple Pencil nicht geprüft** |

- Gesamtläufe: App 737 grün, Server 844 grün; die 2 übersprungenen (Update) einzeln grün für 0.1.1 → 0.1.3 und 0.1.2 → 0.1.3, als Paket und Image. `design.sh` ohne Fehler.
- Ein Zwischenstand lag kurz mit einem roten Test auf `main` (ungeduldiger Echtzeit-Test, Produktcode in Ordnung); der nächste Stand hat ihn behoben. Seitdem pusht `push-gruen.sh` nur Stände, die `app-voll.sh` vollständig grün gesehen hat.
- Neue Helfer in `/root/arbeit-ssc-neutral/skripte`: `app-voll.sh <name>` (Web-Bau, Analyse, alle Tests im eigenen Worktree), `push-gruen.sh`, `ft.sh` (gezielte Tests, knappe Ausgabe), `mont.sh` (Bilder nebeneinander), `b_store.js` (Store-Bilder).
- Neuere Datenbank: App-Schema 6, Server-Migration `1800400000_archived_sets`.

**Neues Design (2026-12-25, seit 2026-12-25 in `main`, samt `feature/rechtslinks`):**

- Vorlage von Thomas umgesetzt; Regeln, Abweichungen und Vorschläge: `docs/DESIGN.md` im App-Repo. Kein neues Paket, keine Änderung an Datenbank, Abgleich oder Server
- Geprüft: App 681 Tests grün, Analyse ohne Meldung; 24 davon neu (Navigation, Startseite, Übeliste, jede Seite in sechs Größen, Kontraste). Zwei-Personen-Ablauf und alle Seiten im Browser gegen eine frische Zentrale ohne Fehler: `/root/arbeit-ssc-neutral/skripte/design.sh`. Nicht geprüft: echte Geräte
- Ältere Browserskripte (`b_e5.js`, `b_ende.js` …) passen nicht mehr zur neuen Navigation, `b_design.js` ersetzt sie
- Dabei behoben: Bühnenmodus füllte bei kurzen Stücken die Fläche nicht; Überläufe bei Metronom, Terminen, KI-Einstellungen und leeren Listen
- Unverändert offen, erneut geprüft: Zentrale nicht eingerichtet (0 Benutzer), Image nicht öffentlich, kein Xcode-Cloud-Produkt

**Freigaben (Stand 2026-12-25, alle erteilt):**

| Nr. | Freigabe | Stand |
|---|---|---|
| 1 | TestFlight-Build | vorbereitet; der erste Workflow muss in Xcode angelegt werden |
| 2 | Server-PR 1, App-PR 2 und 3 mergen | erledigt |
| 3 | Server-Repo, Pakete und Docker-Image veröffentlichen | erledigt; das Image in ghcr.io muss noch im Browser auf „Public“ gestellt werden |
| 4 | Web-App und Zentrale auf dem VPS | läuft, Einrichtung offen |
| 5 | Fehler bei setDING melden | erledigt: setDING/setDING#1958. Die langsamen Zugriffsregeln betrafen nur unser erweitertes Schema, nicht das Original (81 ms bei 100 Personen) |

**Offen (klein):** Audio, Video und Links werden nicht geteilt; Stift-Anmerkungen ohne Abgleich; Silben unter engen Noten stoßen auf schmalen Geräten manchmal aneinander; Ablaufplan-PDF nur englisch beschriftet.

Bleibt liegen: Testskripte `/root/arbeit-ssc-neutral/skripte`, fertige Pakete `/root/arbeit-ssc-neutral/pakete`, `zip` in `/root/arbeit-ssc-neutral/werkzeug`, PocketBase in `/root/.cache/songsetcentral`, Testbrowser `/tmp/ssc-browser`. Es laufen keine Testdienste oder Container.
