# Meine Bibliothek abgleichen

Vorgaben von Thomas am 2026-12-27. Noch nichts davon ist gebaut.

## Vorgaben
1. **Der Betreiber entscheidet.** Schalter „Private Bibliotheken“, Vorgabe **aus**. Wird bei der Einrichtung gefragt und lässt sich später ändern. Vereine lassen ihn aus.
2. **Die Person entscheidet.** Ist es erlaubt, schaltet jede und jeder den Abgleich selbst ein. Ohne Zustimmung bleibt alles auf dem Gerät.
3. **Ausschalten durch den Betreiber** fragt: private Bibliotheken **sofort löschen** (doppelte Bestätigung) oder **nach 30 Tagen**.
4. **Keine Verschlüsselung** vor dem Betreiber.
5. Technisch wie eine Gruppe, in der App heißt sie „Meine“.
6. Wer keine Zentrale hat oder keine nutzen will, bekommt einen **Abgleich über WebDAV**.

## Umsetzung an der Zentrale
- **Eigene Organisation je Person, nicht nur eine Gruppe** in der Organisation des Vereins: Admins und Bibliothekare sehen dort nach den heutigen Regeln
  **alle** Stücke. In einer eigenen Organisation mit genau einem Mitglied greifen die vorhandenen Rechte, Papierkorb, Dateien, Setlisten und Echtzeit unverändert.
- Sie ist als privat gekennzeichnet: keine Einladungen, keine weiteren Mitglieder, eigenes Speicherlimit je Person, nicht in Listen von Organisationen.
- Der Server setzt den Schalter durch, nicht nur die App: Ist er aus, lassen sich keine privaten Organisationen anlegen oder beschreiben.
- Die Betreiberseite zeigt Zahl und Platz, keine Namen und Titel. Wer die Datenbank verwaltet, kann technisch trotzdem hineinsehen; das steht beim Einschalten für die Person dabei.
- Ausschalten: Alle Betroffenen sehen es in der App. In den 30 Tagen ist nur Lesen und Abgleichen auf Geräte möglich. Auf den Geräten bleibt alles, es wird wieder persönlich.
  Wird innerhalb der Frist wieder eingeschaltet, ist nichts verloren.
- Auch „sofort“ löscht nicht aus älteren **Sicherungen** der Zentrale; die laufen nach ihrer Aufbewahrung aus. Der Dialog sagt das.

## Umsetzung in der App
- „Meine“ erscheint nicht als Gruppe, sondern ist die eigene Bibliothek. Persönliche Songs, Fassungen, Setlisten, Dateien und Anmerkungen gehören dazu, neue automatisch.
- **Eine Heimat:** Bei mehreren Zentralen wählt die Person eine. Umziehen geht, danach wird die alte geleert.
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
Hinweis beim Weitergeben („Darfst du das teilen?“), Meldestelle, Nutzungsbedingungen, Vertrag zur Auftragsverarbeitung bei fremdem Hosting.
Noten sind in § 53 Abs. 4 UrhG strenger geschützt als andere Werke. Vor einem öffentlichen Angebot rechtlich prüfen lassen.

## Reihenfolge
| Nr. | Schritt | Aufwand |
|---|---|---|
| 1 | Bündeln (Gleiche Lieder, Teil 3) | groß |
| 2 | Zentrale: Schalter, private Organisation, Ausschalten mit Frist | mittel |
| 3 | App: „Meine“ abgleichen, Heimat, erstes Einschalten | groß |
| 4 | WebDAV-Abgleich | groß |
