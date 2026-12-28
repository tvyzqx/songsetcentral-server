# Private Bibliothek abgleichen

Vorgaben von Thomas am 2026-12-27, am selben Abend um die drei Stufen ergänzt. **Gebaut in 0.1.10** (2026-12-28), bis auf WebDAV, die Meldestelle und den Umzug in einem Schritt.

## Vorgaben
1. **Der Betreiber entscheidet.** Schalter „Private Bibliotheken“ mit drei Stufen. Wird bei der Einrichtung gefragt und lässt sich später ändern.

   | Stufe | Wirkung |
   |---|---|
   | **aus** (Vorgabe) | niemand |
   | **an** | jede Person mit Konto kann es für sich einschalten |
   | **Organisationen entscheiden** | jede Organisation hat einen eigenen Schalter für ihre Admins, Vorgabe **aus**. Wer in mehreren ist: Es reicht, wenn eine es erlaubt |
2. **Die Person entscheidet,** in jeder Stufe. Ist es erlaubt, schaltet jede und jeder den Abgleich selbst ein. Ohne Zustimmung bleibt alles auf dem Gerät.
3. **Fällt die Erlaubnis weg,** beginnt eine Frist von **30 Tagen**: nur lesen und auf Geräte abgleichen. Auf den Geräten bleibt alles. Das gilt,
   wenn der Betreiber ausschaltet, eine Organisation ausschaltet oder jemand sie verlässt, und keine andere es erlaubt.
   **Sofort löschen** (doppelte Bestätigung) kann nur der Betreiber.
4. **Keine Verschlüsselung** vor dem Betreiber.
5. Technisch wie eine Gruppe, in der App heißt sie „Private Bibliothek“ und erscheint nie als Gruppe; ihre Songs heißen weiter „Nur ich“.
6. **Organisationen sehen private Bibliotheken nicht.** Den Speicherplatz je Person legt der Betreiber fest.
7. **Der Server setzt das alles durch,** nicht nur die App.
8. Wer keine Zentrale hat oder keine nutzen will, bekommt einen **Abgleich über WebDAV**.

## Umsetzung an der Zentrale
- **Eigene Organisation je Person, nicht nur eine Gruppe** in der Organisation des Vereins: Admins und Bibliothekare sehen dort nach den heutigen Regeln
  **alle** Stücke. In einer eigenen Organisation mit genau einem Mitglied greifen die vorhandenen Rechte, Papierkorb, Dateien, Setlisten und Echtzeit unverändert.
- Sie ist als privat gekennzeichnet: keine Einladungen, keine weiteren Mitglieder, eigenes Speicherlimit je Person, nicht in Listen von Organisationen.
- Der Server setzt die Schalter durch, nicht nur die App: Ohne Erlaubnis lassen sich keine privaten Organisationen anlegen oder beschreiben. Er prüft neu, wenn sich eine Stufe, der Schalter einer Organisation oder eine Mitgliedschaft ändert.
- Die Betreiberseite zeigt Zahl und Platz, keine Namen und Titel. Wer die Datenbank verwaltet, kann technisch trotzdem hineinsehen; das steht beim Einschalten für die Person dabei.
- Ausschalten: Alle Betroffenen sehen es in der App. In den 30 Tagen ist nur Lesen und Abgleichen auf Geräte möglich. Auf den Geräten bleibt alles, es wird wieder persönlich.
  Wird es innerhalb der Frist wieder erlaubt, egal von wem, ist nichts verloren.
- Auch „sofort“ löscht nicht aus älteren **Sicherungen** der Zentrale; die laufen nach ihrer Aufbewahrung aus. Der Dialog sagt das.

## Umsetzung in der App
- „Meine“ erscheint nicht als Gruppe, sondern ist die eigene Bibliothek. Persönliche Songs, Fassungen, Setlisten, Dateien und Anmerkungen gehören dazu, neue automatisch.
- **Eine Heimat:** Bei mehreren Zentralen wählt die Person eine. Umziehen geht, danach wird die alte geleert.
- **Nichts verlieren, nichts doppelt pflegen** (Thomas, 2026-12-27): Gibt man einen privaten Song an eine Gruppe, bekommt sie eine eigene Ausgabe, die private bleibt.
  Beide sind **automatisch gebündelt**. Eigene Änderungen gelten für beide, wenn man den Song der Gruppe ändern darf; beim Speichern steht dabei „Gilt auch für …“,
  je Song abschaltbar. Eigene Fassungen und die eigene Tonart bleiben getrennt. Ändern **andere** den Song der Gruppe, bleibt die private Ausgabe, wie sie ist,
  und am Song steht ein Hinweis mit „Übernehmen“.
- **Weitergeben an eine Gruppe:** Ein Stück gehört genau einer Organisation. Aus „Meine“ in eine Gruppe entsteht deshalb eine zweite Ausgabe; beide werden gleich
  gebündelt ([Gleiche Lieder](GLEICHE-LIEDER.md), Teil 3) und stehen als ein Eintrag da. Teil 3 kommt darum zuerst.
- Erstes Einschalten auf einem zweiten Gerät mit vorhandenen Songs: gleiche Songs erkennen (`same_song.dart`) und einmal gesammelt fragen, nichts still verdoppeln.
- Ausschalten durch die Person: Daten auf der Zentrale löschen oder dort lassen; auf den Geräten bleiben sie.

## WebDAV
- Heute gibt es nur eine Sicherung der ganzen Bibliothek zum Hoch- und Herunterladen von Hand. Zwei Geräte würden sich dabei überschreiben, das ist kein Abgleich.
- Neu: je Song und Setliste eine Datei mit Änderungsstand, Abgleich beim Start und nach Änderungen, Zusammenführung mit denselben Regeln wie bei der Zentrale (`merge.dart`).
- Nur in den Apps, voraussichtlich nicht im Browser: Der lässt Zugriffe auf fremde Server nur zu, wenn diese es erlauben. Vor dem Bauen mit Nextcloud prüfen.
- Entweder Zentrale oder WebDAV als Heimat, nie beides.

## Für Vereine und Einrichtungen, unabhängig davon
**Je Gruppe, durch die Leitung:** Hinweis „Darfst du das teilen?“ beim Weitergeben eines Songs. Vorgabe: Band **aus**, alle anderen **an**.

Außerdem Meldestelle, Nutzungsbedingungen, Vertrag zur Auftragsverarbeitung bei fremdem Hosting.
Noten sind in § 53 Abs. 4 UrhG strenger geschützt als andere Werke. Vor einem öffentlichen Angebot rechtlich prüfen lassen.

## Reihenfolge
| Nr. | Schritt | Aufwand |
|---|---|---|
| 1 | Bündeln (Gleiche Lieder, Teil 3) | groß |
| 2 | Zentrale: drei Stufen, Schalter je Organisation, private Organisation, Frist; in **einer** Migration mit den beiden Schaltern je Gruppe ([Gleiche Lieder](GLEICHE-LIEDER.md), Teil 2, und unten). Kommt vor Schritt 1 | groß |
| 3 | App: „Meine“ abgleichen, Heimat, erstes Einschalten | groß |
| 4 | WebDAV-Abgleich | groß |

Ältere Apps und ältere Zentralen müssen mit allen drei Schaltern weiter funktionieren.
