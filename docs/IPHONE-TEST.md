# iPhone-Test der Zentrale (höchstens 25 Minuten)

Voraussetzung: TestFlight-Build der App mit dem neuen Design, eine laufende Zentrale (zum Beispiel per Paket auf dem
Mac) und ein zweites Gerät oder ein Browser unter der Adresse der Zentrale. Alles, was am Computer geprüft
werden konnte, ist geprüft; hier geht es nur um das, was nur ein echtes iPhone zeigt.

| Nr. | Tun | Erwartung | ok? |
|---|---|---|---|
| 1 | App über die alte Version installieren und öffnen | Alle bisherigen Stücke, Dateien und Setlisten sind da | |
| 2 | Einrichtungsseite am Computer ausfüllen, QR-Code mit der **Kamera-App** scannen | Seite „Einladung“ öffnet, „In SongSetCentral öffnen“ startet die App mit der Einladung | |
| 3 | Frage „Lokales Netzwerk“ erlauben, „Neu hier“, Konto anlegen | Gruppe erscheint unter „Gruppen“ | |
| 4 | Gruppen → **+** (Zentrale hinzufügen) → **QR-Code scannen** (in der App) | Kamera öffnet, Code wird erkannt | |
| 5 | Songs → **+** → „Dateien wählen“ → eine `.mxl`-Datei aus „Dateien“ wählen, Reiter „Noten“ | Noten erscheinen, gut lesbar in Bildschirmbreite | |
| 6 | Als Leitung: Menü → „Einer Gruppe geben“ | Stück erscheint nach wenigen Sekunden von selbst auf dem zweiten Gerät | |
| 7 | Fassungen → „Neue Fassung“, einen Ton höher, speichern, „Noten“ ansehen | Noten stehen in der neuen Tonart; „Original“ ist unverändert | |
| 8 | Gruppen → Gruppe → Verwaltung → „Meine Stimme“ wählen (zum Beispiel „Bass 2“), Stück öffnen | Nur die eigene Zeile, Hinweis zeigt, welche | |
| 9 | Flugmodus an: Tempo der Fassung ändern. Auf dem zweiten Gerät dasselbe Tempo anders ändern. Flugmodus aus, abgleichen | Karte „Zwei Änderungen“, Auswahl wirkt auf beiden Geräten | |
| 10 | Sets → **+**, Setliste für die Gruppe anlegen, Stück mit Fassung wählen, abspielen (Bühnenmodus) | Fassung und Tonart stimmen | |
| 11 | Originaldatei exportieren und teilen | Datei öffnet sich in einer anderen App | |
| 12 | App schließen und neu öffnen | Noch angemeldet, alles da, auch im Flugmodus | |
| 13 | Neues Design: alle fünf Bereiche öffnen, Gerät drehen, „Dunkel“ unter Home → Zahnrad → Darstellung wählen | Uhrzeit und Akku in der roten Kopfzeile lesbar, nichts abgeschnitten, Leiste unten nicht vom Home-Balken verdeckt | |
| 14 | Song lange drücken → „Zur Übeliste“, dann Üben → „Üben“, Metronom an, beenden | Text oder Noten mit Uhr und Tempo darunter, Sitzung steht im Verlauf | |
| 15 | Song öffnen, vom linken Rand nach rechts wischen; ebenso im Bühnenmodus und in den Einstellungen | Seite folgt dem Finger und geht zurück; halb gewischt bleibt sie | |
| 16 | Im Reiter „Noten“ ganz links ansetzen und wischen | geht zurück, statt den Reiter zu wechseln oder die Noten zu schieben | |
| 17 | Song bearbeiten, etwas tippen, Pfeil oben links | Frage „Änderungen verwerfen?“; Wischen tut hier nichts | |
| 18 | Songs → **+** → „Dateien wählen“, mehrere Dateien auf einmal, darunter eine PDF | Liste mit Fortschritt; die PDF öffnet als Reiter „PDF“, lässt sich zoomen | |
| 19 | PDF → „Anmerken“, mit Finger oder Apple Pencil zeichnen; danach in „Noten“ dasselbe, Gerät drehen | Strich liegt unter der Spitze, Handballen stört mit dem Pencil nicht, nach dem Drehen sitzt er am selben Takt | |
| 20 | Mit dem Pencil gezeichnet, dann mit dem Finger ziehen | Seite bewegt sich, es entsteht kein Strich | |
| 21 | App fünf Minuten in den Hintergrund, inzwischen am zweiten Gerät etwas ändern, zurück in die App | Änderung ist nach wenigen Sekunden da | |
| 22 | Mit einem **Testkonto**: Einstellungen → Sicherheit → „Konto löschen“ | Passwortabfrage, danach „Konto gelöscht“, Songs bleiben lesbar | |

Notiere bei Fehlern Nummer, Bildschirmfoto und Uhrzeit.
