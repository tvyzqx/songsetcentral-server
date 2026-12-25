# iPhone-Test der Zentrale (höchstens 15 Minuten)

Voraussetzung: TestFlight-Build der App mit dem neuen Design, eine laufende Zentrale (zum Beispiel per Paket auf dem
Mac) und ein zweites Gerät oder ein Browser unter der Adresse der Zentrale. Alles, was am Computer geprüft
werden konnte, ist geprüft; hier geht es nur um das, was nur ein echtes iPhone zeigt.

| Nr. | Tun | Erwartung | ok? |
|---|---|---|---|
| 1 | App über die alte Version installieren und öffnen | Alle bisherigen Stücke, Dateien und Setlisten sind da | |
| 2 | Einrichtungsseite am Computer ausfüllen, QR-Code mit der **Kamera-App** scannen | Seite „Einladung“ öffnet, „In SongSetCentral öffnen“ startet die App mit der Einladung | |
| 3 | Frage „Lokales Netzwerk“ erlauben, „Neu hier“, Konto anlegen | Gruppe erscheint unter „Gruppen“ | |
| 4 | Gruppen → **+** (Zentrale hinzufügen) → **QR-Code scannen** (in der App) | Kamera öffnet, Code wird erkannt | |
| 5 | Songs → **+** → „MusicXML / Guitar Pro importieren“ → eine `.mxl`-Datei aus „Dateien“ wählen, Reiter „Noten“ | Noten erscheinen, gut lesbar in Bildschirmbreite | |
| 6 | Als Leitung: Menü → „Einer Gruppe geben“ | Stück erscheint nach „Jetzt abgleichen“ auf dem zweiten Gerät | |
| 7 | Fassungen → „Neue Fassung“, einen Ton höher, speichern, „Noten“ ansehen | Noten stehen in der neuen Tonart; „Original“ ist unverändert | |
| 8 | Gruppen → Gruppe → Verwaltung → „Meine Stimme“ wählen (zum Beispiel „Bass 2“), Stück öffnen | Nur die eigene Zeile, Hinweis zeigt, welche | |
| 9 | Flugmodus an: Tempo der Fassung ändern. Auf dem zweiten Gerät dasselbe Tempo anders ändern. Flugmodus aus, abgleichen | Karte „Zwei Änderungen“, Auswahl wirkt auf beiden Geräten | |
| 10 | Sets → **+**, Setliste für die Gruppe anlegen, Stück mit Fassung wählen, abspielen (Bühnenmodus) | Fassung und Tonart stimmen | |
| 11 | Originaldatei exportieren und teilen | Datei öffnet sich in einer anderen App | |
| 12 | App schließen und neu öffnen | Noch angemeldet, alles da, auch im Flugmodus | |
| 13 | Neues Design: alle fünf Bereiche öffnen, Gerät drehen, „Dunkel“ unter Home → Zahnrad → Darstellung wählen | Uhrzeit und Akku in der roten Kopfzeile lesbar, nichts abgeschnitten, Leiste unten nicht vom Home-Balken verdeckt | |
| 14 | Song lange drücken → „Zur Übeliste“, dann Üben → „Üben“, Metronom an, beenden | Text oder Noten mit Uhr und Tempo darunter, Sitzung steht im Verlauf | |

Notiere bei Fehlern Nummer, Bildschirmfoto und Uhrzeit.
