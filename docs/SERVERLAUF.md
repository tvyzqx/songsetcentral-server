# Serverlauf (Zweig `server-ausbau`)

Eigener Stand der Sitzung vom 2026-12-26, die nur am Server arbeitet. `FORTSCHRITT.md` gehört der parallelen Sitzung.
Was nur ein Mensch prüfen oder entscheiden kann, steht in der [Prüfliste](PRUEFLISTE-SERVER.md).

| Nr. | Thema | Stand | Geprüft |
|---|---|---|---|
| 1 | Betreiberseite `/operator` | fertig | `operator_test.dart` (Betreiber, Admin, Leitung, Mitglied, Fremder, ohne Anmeldung; keine Namen, Titel, Adressen), Browser hell/dunkel, Handybreite, de/en |
| 2 | Befehl `diagnose` | fertig | `operator_test.dart` mit einem Proxy, der die üblichen Fehler macht; Debian 13; Betreiberseite |
| 3 | Sicherungen | fertig | `backup_copies_test.dart`; echter S3-Server (SeaweedFS) im Container mit Signaturprüfung und großer Datei; Beschreibung des Formats mit unabhängigem Python-Skript entschlüsselt |
| 4 | Update und Rückkehr | fertig für Linux und Docker | `rollback_test.dart` (0.1.4 → neu → 0.1.4 → neu), Debian 13 mit systemd. **Mac und Windows:** zwei Schritte statt einem Befehl |
| 5 | Beispiele für Proxys und NAS | fertig | `proxy_examples_test.dart`: Caddy, nginx, Traefik mit https, 10 MB, Echtzeit, echter und gefälschter Besucheradresse; NAS-Datei im Container, **nicht auf einem echten NAS** |
| 6 | Docker-Image | fertig | 143 statt 168 MB, Paket 43 statt 51 MB; Benutzer 65532, Dateisystem nur lesbar, keine Sonderrechte; Stückliste `LICENSES/sbom.cdx.json` mit 400 Teilen |
| 7 | Kontoseite `/account` | fertig | `account_test.dart`, Browser |
| 8 | Datenauskunft als ZIP | fertig | `account_test.dart` (nichts von anderen), ZIP im Browser erzeugt und geprüft |
| 9 | Protokoll für Admins | fertig | `administration_test.dart` in allen Rollen |
| 10 | Einladungen | fertig | `administration_test.dart`, auch vier gleichzeitige Beitritte bei zwei Plätzen |
| 11 | E-Mails | fertig | `mails_test.dart` nur gegen einen Mailserver im Test; Darstellung in echten Postfächern nicht geprüft |
| 12 | Organisation umziehen | fertig | `transfer_test.dart`, dazu Docker-Ablauf mit `zentrale.sh` |
| 13 | Prüfbefehl `check` | fertig | `check_test.dart` |
| 14 | Speicher je Gruppe, gleiche Dateien einmal | fertig | `administration_test.dart` |
| 15 | Nur-Lese-Schlüssel | fertig | `administration_test.dart` |
| 16 | Update von jeder Version | fertig | 0.1.0, 0.1.1, 0.1.2, 0.1.3, 0.1.4 → neu, als Paket und Image, mit Daten jeder Art |
| 17 | Ausfälle | fertig | `failures_test.dart`: Abbruch beim Schreiben, volle Platte, Neustart im Abgleich |
| 18 | Zufallstest | fertig | `sync_fuzz_test.dart`: 3 Startwerte im normalen Lauf, 10 weitere mit je 100 Schritten einzeln |
| 19 | Beschreibung der Schnittstelle | fertig | [`docs/schnittstelle`](schnittstelle/README.md), `api_description_test.dart`; neu erzeugen mit `make api-docs` |
| 20 | Verbesserungen von setDING | nichts zu tun | Übernommen wurde Commit 8a9b01b2 vom 24.12.2026. Am 26.12. ist das der neueste Stand dort |
| 21 | Dauer der Testläufe | fertig | Voller Lauf mit zwei Testdateien gleichzeitig: 3:29 statt 6:05 Minuten, obwohl es 938 statt 869 Tests sind (Stand mit der parallelen Sitzung zusammen). Leere Datenbank und billigerer Passwort-Hash nur im Test |
| 22 | Anleitungen | fertig | Betrieb, Umzug, Notfall neu, Installation angepasst, de/en, mit Bildern; Links geprüft |

**Schlusslauf 2026-12-26:** 918 Tests grün, keiner übersprungen (mit Paket und Image), Analyse ohne Meldung; danach Update von 0.1.0 bis
0.1.4 als Paket und Image grün. `origin/main` war dabei unverändert enthalten, stand aber auf „in Arbeit“: nicht auf `main` gepusht.

## Beim Prüfen gefunden und behoben

| Fund | Folge vorher |
|---|---|
| **Nach dem Zurückspielen einer Sicherung zählte die Zentrale beim alten Stand weiter** | Geräte, die schon weiter waren, hätten neue Änderungen still übersprungen. Jetzt holen alle Geräte die Daten einmal neu, auch nach `rollback` auf 0.1.4 |
| Eine Änderung an Tabellen in der PocketBase-Verwaltung schreibt eine Datei in den Programmordner | im nur lesbaren Image ein Fehler, sonst eine Datei, die das nächste Update vergisst; jetzt abgeschaltet (`--automigrate=false`) |
| E-Mail über eine Anmeldung an einem neuen Gerät und „Passwort vergessen“ nur auf Englisch | jetzt Deutsch, Englisch oder beides |
| `restore` mit dem vollen Namen einer Kopie hätte endlos wiederhergestellt (eigener Fehler, vor dem Pushen auf main gefunden) | behoben und im Test |
| Ein falscher Zeitplan für die Probe ließ den Server mit einem Absturz enden | jetzt eine klare Meldung |
| Das Protokoll vermerkte gelöschte Gruppen und geschlossene Organisationen nur nach etwa jedem zweiten Serverstart: PocketBase lädt die Hook-Dateien in zufälliger Reihenfolge, und das Löschen gibt nicht weiter (beim Zusammenführen gefunden) | die Person wird im Löschweg selbst vermerkt; 30 Serverstarts geprüft |
| Gelöschte Ansagen der Pinnwand ohne Titel im Protokoll | behoben und im Test |
| Namen gelöschter Konten im neuen Protokoll | werden beim Löschen des Kontos entfernt |

## Entscheidungen

| Nr. | Entscheidung | Warum |
|---|---|---|
| S1 | Tests kopieren eine einmal vorbereitete leere Datenbank | schneller, ohne Tests wegzulassen; ältere Schemas gehen weiter den ganzen Weg |
| S2 | Verschlüsselt wird die zweite Kopie, nicht die Sicherung neben den Daten | dort lägen Schlüssel und Daten auf derselben Platte, das schützt vor nichts |
| S3 | AES-256-GCM mit Mitteln von PocketBase statt eines weiteren Programms (age) | keine neue Abhängigkeit für fünf Systeme; Format ist beschrieben. Preis: Kopien sind ein Drittel größer |
| S4 | Der Schlüssel entsteht von selbst und liegt in `keys`, nie bei den Kopien | niemand muss einen erfinden; die Anleitung sagt, dass man ihn aufschreiben muss |
| S5 | Eine Marke in Datenbank und `keys` verrät zurückgespielte Daten; dann steigen alle Stände | wirkt bei jedem Weg der Wiederherstellung, auch in der PocketBase-Verwaltung |
| S6 | `rollback` spielt auch die Daten von vor dem Update zurück und hebt die späteren als Sicherung auf | eine alte Version kann neue Tabellen nicht pflegen |
| S7 | Update-Befehl für Docker als kleines Skript `zentrale.sh` | das Image hat bewusst keine Shell |
| S8 | Die Betreiberseite nutzt den Zugang der PocketBase-Verwaltung | kein zweites Rechtesystem; Admins einer Organisation sind keine Betreiber |
| S9 | Verwaltung (Einladungen, Protokoll, Speicher, Schlüssel) auf der Kontoseite im Browser | geht ohne Änderung an der App |
| S10 | ZIP mit den eigenen Daten baut der Browser aus einer Antwort des Servers | der Server müsste sonst alles im Speicher packen; die App kann dieselbe Adresse nutzen |
| S11 | Datenauskunft enthält Beiträge zur Gruppe nur als Liste | Texte und Noten gehören der Gruppe und tragen oft Rechte Dritter |
| S12 | Protokoll nennt nur, was jemand ausdrücklich getan hat, nicht die Folgen | „Gruppe gelöscht“ statt 200 gelöschter Setlisten; 90 Tage |
| S13 | Nicht verschickte Mails werden mit neuem Link erneut verschickt, der Link wird nicht gespeichert | sonst lägen gültige Links in der Datenbank und in Sicherungen |
| S14 | Umzug einer Organisation ohne Passwörter; unbestätigte Konten verbindet nur der Betreiber ausdrücklich | sonst könnte sich jemand mit fremder Adresse vorher ein Konto anlegen und die Rechte erben |
| S15 | Schlüssel für Webseiten in der Kopfzeile `X-SSC-Key`, nicht in der Adresse | stünde sonst in Protokollen; PocketBase lehnt fremde Werte in `Authorization` ab |
| S16 | Freier Platz im Container nur über eine Schreibprobe mit 64 MB | im Image gibt es kein Programm, das ihn nennt |
| S17 | Aus dem Paket entfernt: Teile der Web-App, die sie nie lädt (andere Zeichenwege, Fehlersuchdaten) | 20 MB; die Liste der genutzten steht in `flutter_bootstrap.js`, nur dann wird entfernt |
| S18 | Traefik-Beispiel ohne Docker-Schnittstelle | wer sie hat, hat Verwalterrechte auf dem Computer |

## Zusammenführen mit der parallelen Sitzung

**Erledigt am 2026-12-26 mit `main` (0.1.5).** Der folgende Text beschreibt den Stand davor.

Am 2026-12-26 mittags stand `FORTSCHRITT.md` auf `main` auf „in Arbeit“, deshalb liegt alles auf dem Zweig `server-ausbau`.
Eine Probe mit dem örtlichen Stand der anderen Sitzung (Commit 3f2d732, noch nicht auf GitHub) war mit 938 Tests grün. Nötig war nur:

1. `git merge origin/main`; Konflikt in `server/test/golden/rules.txt`: eine Seite nehmen, dann `make rules-golden` und den Unterschied lesen.
2. In `server/test/api_description_test.dart` die neuen Adressen beschreiben (`GET`, `POST`, `DELETE /api/ssc/calendar-link`, `GET /calendar/{file}`), dann `make api-docs`.
3. Voller Lauf, dazu die Tests mit Images (`skripte/paket.sh`, `skripte/updates.sh`).

Speicher je Gruppe, Protokoll und Umzug kennen Aufnahmen (`song_media`) und Pinnwand (`posts`) schon; Kalender-Adressen und
gemeinsames Blättern ziehen absichtlich nicht mit um.

## Migrationen

`1800900000_server_state`, `1800910000_mail_queue`, `1800920000_administration`. Alle nur neue Tabellen und Felder.

## Werkzeuge auf dem VPS

Alles in `/root/arbeit-ssc-server`: `skripte/test.sh <protokoll> <tests>`, `skripte/volltest.sh <name>`,
`skripte/paket.sh <version>` (Paket und Image `ssc-srv-test:<version>`), `skripte/updates.sh <version>` (Update von jeder Version),
`skripte/b.sh b_konto.js` (Browserlauf). Tests mit Images brauchen `SSC_TEST_IMAGE` und `SSC_TEST_PREVIOUS_IMAGE`.
