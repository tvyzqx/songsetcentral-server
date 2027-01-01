# Datenbank im Browser: Fehler beim Neuladen und mit mehreren Tabs

Stand 2027-01-01. **Offen**, betrifft nur die Web-App, auch 0.1.16 bis 0.1.18. iPhone und Android nutzen eine andere Anbindung.

**Was passiert:** Wird die Web-App neu geladen oder ein zweiter Tab geöffnet, während sie ihre Datenbank anlegt, greifen zwei Worker zugleich auf dieselbe Datei zu. Die App startet dann nicht („disk I/O error“, „unknown error“), selten ist die Datenbank beschädigt. Im Browserlauf stand dafür nur „PAGEERR Error“. Was schon abgeglichen war, liegt weiter auf der Zentrale; nicht Abgeglichenes in diesem Browser kann verloren gehen.

**Neuer Auslöser (2026-12-31):** Beim Import von 203 kleinen PDFs am Stück, ein Tab, ohne Neuladen, bei laufendem Abgleich meldete der Browser nach rund 185 Dateien „database disk image is malformed“; danach scheiterte alles Weitere. Ein zweiter Lauf hatte eine einzelne nicht gelesene Datei (Ursache nicht aufgezeichnet). 53 Dateien liefen fehlerfrei, Speicher war genug frei. Außerhalb des Browsers liefen 200 Dateien fehlerfrei.

**Nachgeprüft (2026-12-31, Chromium 161):**

- Derselbe Import lief danach zweimal ohne Datenbankfehler (184 s und 198 s). Ohne die Code-Optimierung des Browsers (`--no-maglev --no-turbofan`) gab es in einem Lauf 8 Fehler. Der Fehler ist also sporadisch und kommt nicht von der Optimierung.
- Unabhängig davon stürzt die Seite selten beim Schließen der Bühne nach dem Teilen eines Liederbuchs in 60 Songs ab. In der letzten Reihe war es 1 von 12 Läufen, und zwar ohne Optimierung; davor kam es häufiger vor. Der Speicher lag bei höchstens 560 MB, die Ursache ist offen. 20-mal Öffnen und Schließen ohne Buch lief ohne Absturz.

**Messung** (`skripte/dbstress.sh`: neu laden beim Anlegen, dann zweiter Tab; `gastorg.sh`: üblicher Ablauf). Ein einfacher Start ohne Neuladen gelang mit 2.33.0 40 von 40 Mal.

| drift / sqlite3 | Härtetest gescheitert | Browserläufe |
|---|---|---|
| 2.33.0 / 3.3.2 (in 0.1.16 und 0.1.17) | 36 von 36 | laufen, `gastorg.sh` scheitert manchmal |
| 2.34.4 / 3.5.2 | 2 von 36 | Abgleich hängt; Fehler von drift 2.34.3 bei verschachtelten Transaktionen |
| 2.35.2 / 3.5.2 | 0 von 36 | `gastorg.sh` 4 von 4 gescheitert, einmal SQLite-Fehler beim Start |

**Vor 0.1.17 (2027-01-01):** derselbe Ablauf (`skripte/ab14.sh`) mit drei Web-Bauen auf drift 2.33.0. Fehler beim ersten Anlegen: 0.1.17 in 3 von 25 Läufen, 0.1.16 in 0 von 11, ein Bau vom 2026-12-31 in 0 von 12. Der Unterschied ist zu klein für eine Aussage, eine Häufung durch 0.1.17 ist nicht ausgeschlossen.

**Update der Datenbank (2027-01-01, `skripte/dbupdate.sh`):** 0.1.18 stellt die Datenbank von Version 11 auf 12 um. Web-App gerade erst angelegt, verlassen und wieder geöffnet: mit Update auf 0.1.18 in 2 von 84 Fällen beschädigt („malformed“), 0.1.17 ohne Update in 1 von 66. Das Update löst den Fehler also nicht erkennbar aus. Blieb die App nach dem ersten Start 1,5 Sekunden offen, war in 60 Fällen nichts beschädigt.

**Vermutete Ursache:** `WasmFile.xUnlock` in sqlite3 3.5.2 setzt `lockStatus` nicht zurück, danach sperrt `xLock` nicht mehr. Laut Änderungsprotokoll behebt sqlite3 3.9.2 Sperrfehler in `WasmVfs` (Issue 439). Nicht mit 3.9.2 geprüft.

**Nächste Schritte:** drift ab 2.35.2 zusammen mit sqlite3 ab 3.9.2 prüfen. Dem steht heute `drift_dev` entgegen (braucht analyzer 13, `freezed` 3.2.5 höchstens 10). Oder die App legt die Datenbank unter einer eigenen Sperre (`navigator.locks`) an und zeigt bei einem Fehler „Neu laden“ statt einer leeren Seite. Erst übernehmen, wenn `dbstress.sh` und jeder Browserlauf mehrmals grün sind.
