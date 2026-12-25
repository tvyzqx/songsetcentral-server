# Prüfliste für 0.1.4

Ein Rundgang, nach Situationen sortiert. Ersetzt `IPHONE-TEST.md` und enthält dessen offene Punkte.
Hier steht nur, was Tests nicht zeigen können oder was Geschmackssache ist.

**Vorbereitung:** TestFlight-Build auf iPhone und iPad, ein Computer mit https://ssc.t-velope.cc, und die Dateien aus
[`docs/pruefung`](pruefung) in „Dateien“ auf dem iPhone. Bei Fehlern bitte Nummer, Bildschirmfoto und Uhrzeit notieren.

## Die 10 wichtigsten Punkte (rund 25 Minuten)

| Nr. | Kurz | Punkt |
|---|---|---|
| 1 | Alte Daten sind nach dem Update noch da | A1 |
| 2 | Alle Prüfdateien auf einmal importieren: aus Paaren wird je ein Song | A3 |
| 3 | „Kombiniert“ ist auf dem iPhone gut lesbar | A4 |
| 4 | „Bitte ansehen“ mit dem Finger bedienen | A6 |
| 5 | Einladung per QR-Code | C1 |
| 6 | Termin anlegen, der andere sagt zu | C3 |
| 7 | Noten auf der Bühne, blättern per Tipp und Pedal | E1, E2 |
| 8 | PDF auf der Bühne, halbe Seiten | E3 |
| 9 | Mit dem Pencil zeichnen, Strich erscheint auf dem iPhone | B1, B3 |
| 10 | Konto löschen mit einem Testkonto | C9 |

## Schon automatisch geprüft (muss niemand wiederholen)

- Rechte auf Termine, Proben, Umfragen, Antworten und Anmerkungen als Leitung, Planer, Mitglied, Fremder, andere Gruppe und ohne Anmeldung, direkt an der Schnittstelle
- Abgleich zwischen mehreren Geräten, auch offline, mit Konflikten, und gegen eine Zentrale 0.1.3
- Trennen eines zusammengeführten Songs ohne Verlust, beide Originaldateien byte-gleich
- Silbentrennung und Zusammenführen an 24 gemeinfreien Liedern ([Zahlen](ZUSAMMENFUEHREN.md))
- Jede Seite in sechs Größen, hell und dunkel, mit doppelter Schrift; Namen für die Vorlesefunktion, Tippflächen und Tabulatortaste
- 1000 Songs und 100 Setlisten

## A. iPhone allein

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| A1 | App über die alte Version installieren und öffnen | Alle Songs, Dateien und Setlisten sind da | |
| A2 | Alle fünf Bereiche öffnen, Gerät drehen, unter Home → Zahnrad → Darstellung „Dunkel“ wählen | Uhrzeit und Akku lesbar, nichts abgeschnitten, Leiste unten frei vom Home-Balken | |
| A3 | Songs → **+** → „Dateien wählen“, alle Dateien aus `docs/pruefung` auf einmal | Fortschritt läuft; am Ende „2 fertig, 1 bitte ansehen“; aus jedem „Paar“ ist ein Song geworden | |
| A4 | „Alle meine Entchen“ → „Kombiniert“ | Noten, Text und Akkorde gut lesbar, Silben überdecken sich nicht | |
| A5 | Dort oben auf die Ansicht tippen, alle vier ausprobieren, dann Kapo 3 | Blatt lässt die Noten dahinter erkennen; bei Kapo ändern sich nur die Akkorde | |
| A6 | Songs → „Ein Song bitte ansehen“ → „Oh! Susanna“ | Springt zur blauen Stelle; Silbe antippen trifft gut; Pfeile schieben, Rückgängig geht; die Tastatur verdeckt die Felder nicht | |
| A7 | Songs → „Stille Nacht“ → ChordPro, Noten, Kombiniert | Text steht in B, die Noten in C; die App sagt das und gleicht auf Wunsch an | |
| A8 | Menü des Songs → „Wieder trennen“ | Wieder zwei Songs | |
| A9 | „Hänschen klein.cho“ ein zweites Mal importieren | Frage: behalten, ersetzen, überspringen | |
| A10 | Song öffnen, vom linken Rand wischen; ebenso in „Kombiniert“ ganz links | Seite folgt dem Finger und geht zurück, die Noten verschieben sich nicht | |
| A11 | Song bearbeiten, etwas tippen, Pfeil oben links | Frage „Änderungen verwerfen?“ | |
| A12 | Kombiniert → Ansicht → „Drucken oder als PDF teilen“ | Teilen-Menü öffnet sich, Notenblatt ist sauber gesetzt | |
| A13 | Üben → „Üben“, Metronom an, beenden | Noten oder Text mit Uhr darunter, Sitzung steht im Verlauf | |
| A14 | Bedienungshilfen → VoiceOver an, einen Song öffnen und auf die Bühne gehen | Alle Knöpfe werden sinnvoll vorgelesen | |

## B. iPad mit Stift

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| B1 | „Morgenlied“ → PDF → „Anmerken“, mit dem Pencil zeichnen | Strich liegt unter der Spitze, der Handballen stört nicht | |
| B2 | Danach mit dem Finger ziehen | Seite bewegt sich, kein Strich | |
| B3 | In den Noten eines **Gruppensongs** zeichnen, dann denselben Song auf dem iPhone öffnen (gleiches Konto) | Strich erscheint nach wenigen Sekunden am selben Takt; auf dem iPhone radiert, ist er auch auf dem iPad weg | |
| B4 | iPad drehen | Strich sitzt am selben Takt | |
| B5 | Songs, Setliste und „Kombiniert“ quer ansehen | Platz ist sinnvoll genutzt | |

## C. Zu zweit

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| C1 | Einladung am Computer öffnen, QR-Code mit der Kamera-App scannen | „In SongSetCentral öffnen“ startet die App, Konto anlegen, Gruppe erscheint | |
| C2 | Gruppen → **+** → „QR-Code scannen“ in der App | Kamera öffnet, Code wird erkannt; Frage „Lokales Netzwerk“ kommt nur bei einer Zentrale im WLAN | |
| C3 | Gruppen → Termine → **+**, Gruppe wählen; der andere sagt zu und schreibt eine Bemerkung | Zusage mit Name und Bemerkung erscheint nach Sekunden | |
| C4 | Dasselbe mit einer Probe (mit Songs) und einer Umfrage | Alle sehen die Antworten; aus dem besten Vorschlag wird ein Termin | |
| C5 | Im Flugmodus antworten, Flugmodus aus | Antwort kommt nach | |
| C6 | Mehrere Songs auswählen (Songs → Menü) → „Einer Gruppe geben“ | Songs erscheinen beim anderen von selbst | |
| C7 | Setliste löschen, Gruppe → Verwaltung → Papierkorb → wiederherstellen | Setliste ist bei beiden wieder da | |
| C8 | App fünf Minuten im Hintergrund, der andere ändert etwas, zurück in die App | Änderung ist nach wenigen Sekunden da | |
| C9 | Mit einem **Testkonto**: Einstellungen → Sicherheit → „Konto löschen“ | „Konto gelöscht“, Songs bleiben lesbar | |

## D. Am Computer

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| D1 | https://ssc.t-velope.cc in Safari und Chrome öffnen | Lädt zügig, Noten sehen aus wie auf dem iPhone | |
| D2 | Setliste → Ablaufplan als PDF, einmal mit einem Song in fremder Schrift | Deutsch beschriftet, alle Zeichen da | |
| D3 | Setliste als Vorlage nutzen, daraus eine neue machen, mit einem Termin verbinden | Neue Setliste hat dieselben Einträge und steht beim Termin | |
| D4 | „Passwort vergessen“ mit dem eigenen Konto | E-Mail kommt an, nicht im Spam | |
| D5 | Hilfe lesen (Einstellungen → Hilfe) | Verständlich, nichts fehlt | |

## E. Auf der Bühne

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| E1 | Song mit Noten → Vollbild, rechts und links tippen, in der Mitte tippen | Blättert um ganze Zeilen, keine ist durchgeschnitten; Mitte blendet die Bedienung aus | |
| E2 | Fußpedal koppeln, blättern; dasselbe in einer Setliste | Pedal blättert in Text, Noten und PDF | |
| E3 | „Morgenlied“ auf die Bühne, „Halbe Seiten“ einschalten, blättern | Oben kommt die nächste Seite, unten bleibt die alte; goldene Linie dazwischen | |
| E4 | Weiß auf Schwarz und Schwarz auf Weiß im dunklen Raum | Was ist angenehmer? | |
| E5 | Bildschirm bleibt an, Gerät liegt fünf Minuten | Kein Sperren | |

## Entscheidungen für dich

| | Frage | Empfehlung |
|---|---|---|
| ☐ | Soll ein Song mit Text und Noten immer mit „Kombiniert“ aufgehen, auch ohne „So lese ich“? Heute nur, wenn er zusammengeführt wurde | So lassen |
| ☐ | Bühne mit Noten: Weiß auf Schwarz als Vorgabe? | Ja, wie bisher |
| ☐ | Tippen am Rand blättert jetzt auch bei Text; vorher blendete jeder Tipp die Bedienung ein | Behalten |
| ☐ | Dürfen Mitglieder selbst Termine vorschlagen? Heute nur Leitung und Planer | Erst einmal nein |
| ☐ | Soll die kombinierte Fassung automatisch an die Gruppe gehen? Heute bleibt sie auf dem Gerät, jedes Gerät kann selbst zusammenführen | Nach ersten Erfahrungen entscheiden |
| ☐ | Datenschutzerklärung nach [Entwurf 0.1.4](entwuerfe/datenschutz-0.1.4.md) ändern | Ja, vor den ersten fremden Konten |
| ☐ | App-Symbol wählen, Store-Texte ansehen (App-Repo, `docs/entwuerfe`) | Geschmackssache; ohne Wahl bleibt das jetzige Symbol |
