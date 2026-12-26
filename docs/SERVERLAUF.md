# Serverlauf (Zweig `server-ausbau`)

Eigener Stand der Sitzung vom 2026-12-26, die nur am Server arbeitet. `FORTSCHRITT.md` gehört der parallelen Sitzung.
Arbeitsordner auf dem VPS: `/root/arbeit-ssc-server` (Klon `repo`, Skripte `skripte`, Protokolle `logs`).

| Nr. | Thema | Stand | Geprüft |
|---|---|---|---|
| 20 | Verbesserungen von setDING | fertig | Übernommen wurde Commit 8a9b01b2 (24.12.2026). Am 26.12. ist das der neueste Stand dort, es gibt nichts Neues zu übernehmen |
| 21 | Dauer der Testläufe | in Arbeit | |

## Entscheidungen

| Nr. | Entscheidung | Warum |
|---|---|---|
| S1 | Tests kopieren eine einmal vorbereitete leere Datenbank, statt für jeden Testserver alle Migrationen laufen zu lassen | Start 0,35 s statt 1,4 s; ältere Schemas und verschlüsselte Einstellungen gehen weiter den ganzen Weg |
