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
