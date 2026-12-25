# Entscheidungen

| Nr. | Entscheidung | Warum |
|---|---|---|
| 1 | Zweig `main` im Server-Repo enthält nur die unveränderte Übernahme und die Testumgebung, alles Weitere liegt auf `feature/zentrale` | der Sammel-PR zeigt genau unsere Änderungen |
| 2 | Technische Namen: Umgebungsvariablen `SSC_…`, Schnittstelle `/api/ssc/…`, Kopfzeile `X-SSC-Version` | kurz, kein „setDING“ mehr |
| 3 | Nicht übernommen: Betreiber-Skripte von setDING (Tunnel, SSH-Härtung), Website-Server, App-Testhelfer | gehören zu deren Betrieb, nicht zur Zentrale |
| 4 | Die Architekturentscheidungen von setDING liegen unverändert unter `docs/herkunft-setding`; `ADR-…` und `#…` in Kommentaren beziehen sich darauf | Begründungen bleiben nachlesbar |
| 5 | MusicXML wird am Inhalt erkannt (Wurzelelement bzw. Inhaltsverzeichnis der `.mxl`), nicht nur am Dateityp | PocketBase sieht nur „XML“, „ZIP“ oder „Text“; sonst kämen vorher abgelehnte SVG- und beliebige XML-Dateien durch |
| 6 | Prüfsumme (`sha256`) schickt das hochladende Gerät mit, danach unveränderlich | Server-Hooks können Binärdaten nicht zuverlässig hashen; andere Geräte prüfen damit den Download |
| 7 | Einladungslink zur App enthält die Adresse der Zentrale: `songsetcentral://invite/<token>?server=<url>` | die App ist an keinen Server gebunden |
| 8 | P1: Freigabe je Gruppe klappt mit den setDING-Hooks, kein eigenes Schema nötig | Freigaben, Entzug, Austritt und Wieder-Freigabe sind getestet |
| 9 | Zugriffsregeln ohne Verknüpfung über Mitgliedschaften: der Server führt je Person versteckte Felder `acc_…` | mit den setDING-Regeln dauerte eine Seite bei 3000 Stücken und 100 Personen über 30 s, jetzt 60 ms |
| 10 | Erste Freigaben kommen mit dem Anlegen des Stücks (`share_groups`), nicht danach | ein Stück ist nie kurz für zu viele sichtbar |
| 11 | Ohne Angabe: Stücke von Verwaltern gehen an alle Gruppen, die einer Leitung an ihre Gruppen. Die App schickt immer eine Auswahl | verhält sich wie setDING, eine Leitung kann nie über ihre Gruppen hinaus freigeben |
| 12 | Entfernt: `arrangements` (ersetzt durch `song_versions`), Setlisten anderer Gruppen und gruppenübergreifende Spielstatistik | die beiden Letzten zeigen Daten fremder Gruppen und werden von der App nicht gebraucht |
| 13 | Feldweises Zusammenführen über `field_revs` je Datensatz; gleichzeitige Schreibvorgänge bekommen `409 stale` und werden wiederholt | setDING prüfte gegen den Stand vor der Transaktion, dabei konnte eine Änderung still verloren gehen |
| 14 | Eigene Noten einer Fassung liegen unveränderlich in `version_files`; Fassung und Verlauf verweisen darauf | Wiederherstellen braucht die alten Dateien, sonst gäbe es Dateikonflikte |
| 15 | Vorgabe für neue Fassungen: „Alle“ nur bei Band, sonst „Nur Leitung“; „Fest“ ist keine Vorgabe | eine neue Fassung, die sofort gesperrt ist, nützt niemandem |
| 16 | Erste Fassung einer Gruppe wird automatisch Standard; „kein Standard“ (= Original) bleibt wählbar | weniger Handgriffe |
| 17 | Migrationen ohne Rückweg | vor jedem Update läuft eine Sicherung, zurück heißt Wiederherstellen |
