# Verwaltung: Betreiber, Organisation, Gruppe

Entschieden mit Thomas am 2026-12-29, gebaut für 0.1.15.

## Vorgaben
1. **Der Betreiber verwaltet im Browser** (`/operator`, eigener Zugang), **die Organisation in der App** (auch in der Web-App). Ein normales Konto bekommt nie Betreiberrechte.
2. Der Betreiber sieht **Namen, E-Mail-Adressen, Rollen und Zahlen**, aber keine Songtitel, Texte, Noten oder Termine. Private Bibliotheken bleiben reine Zahlen: keine Liste, kein Name, auch nicht an einem Konto.
3. **Immer dieselbe Oberfläche**, egal ob privat, eine Organisation mit mehreren Gruppen oder viele Organisationen. Keine Frage nach der Nutzungsart.
4. **Kopieren in die eigene Bibliothek** auf drei Ebenen, die obere sticht. „Nirgends“ gilt auch für Leitungen.

| Nutzung | Wo man was findet |
|---|---|
| Privat, eine Person | `/operator` → Betrieb für Sicherungen; in der App nur die eigene Bibliothek |
| Eine Organisation, mehrere Gruppen | App → „Gruppen“ → Name der Organisation; `/operator` nur für Regeln und Betrieb |
| Mehrere Organisationen | `/operator` → Organisationen; jede verwaltet sich in der App selbst |

## Umsetzung an der Zentrale
- `lib/manage.js`: Organisationen und Konten, nur für Superuser. Jede Änderung geht durch dieselben Speicherwege wie in der App, also gelten die Hooks (letzter Admin bleibt, Austritt nimmt Gruppen mit) und das Protokoll nennt den Betreiber.
- `lib/copies.js`: Stufe des Betreibers in `ssc_state` (`copies`), Wahl der Organisation in `organizations.copies` (Migration `1801400000`). Die App bekommt das Ergebnis fertig als `copies_rule` (`yes`, `no`, `groups`) und muss die Ebenen nicht kennen. Ändert der Betreiber die Stufe, bekommen alle Organisationen eine neue Revision, damit die Apps nachfragen.
- Vorgabe ist überall „die Ebene darunter entscheidet“, also wie vor 0.1.15.
- Löschen in zwei Schritten: schließen (30 Tage Papierkorb), dann endgültig mit eingegebenem Namen.

## Umsetzung in der App
- `organization_screen.dart`: Gruppen, Personen, Einladungen, Regeln, Protokoll. Alles wird beim Öffnen gelesen, nichts davon ist offline nötig. Ältere Zentralen: Was sie nicht kennen, fehlt.
- `copy_to_mine.dart`: ein Weg für Gruppe, Mehrfachauswahl und Song. Gleichnamige eigene Songs werden einmal gesammelt gefragt: verbinden, zusätzlich kopieren oder auslassen. Verbinden überschreibt nichts.

## Grenzen
- Kopieren lässt sich technisch nicht verhindern. Apps vor 0.1.15 kennen nur die Einstellung der Gruppe.
- Eine Suche nach Konten steht mit dem Suchwort im Anfrageprotokoll der Zentrale, das nur der Betreiber lesen kann.
- Zurückholen einer geschlossenen Organisation geht nur auf `/operator`.
