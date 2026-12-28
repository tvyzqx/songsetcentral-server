# Party-Modus: mitsingen ohne App

Wunsch von Thomas am 2026-12-28, am selben Tag freigegeben und **gebaut für 0.1.12**. In der App heißt es „Mitsingen für Gäste“.

## Vorgaben
1. Eine Gruppe gibt eine **Setliste für kurze Zeit** auf der Zentrale zum Mitlesen frei, für Gäste ohne App und ohne Konto.
2. Die Anzeige zeigt immer **das aktuelle Lied**; das Gerät, das freigibt, **steuert** sie.
3. Gäste können jederzeit **selbst blättern**, auch ohne Verbindung. Alle Texte sind beim Öffnen geladen, „Zum aktuellen Lied“ führt zurück.
4. **Nur Text**; Akkorde lassen sich beim Freigeben dazuschalten. Keine Noten, keine PDF.
5. Zugang über **QR-Code mit geheimer Adresse**, ohne PIN. Dauer 3, 6 (Vorgabe), 12 oder 24 Stunden, von Hand jederzeit zu beenden.
6. Freigeben dürfen **Leitung und Planer**. Einzelne Lieder lassen sich abwählen; läuft eines davon, steht bei Gästen „Gleich geht es weiter“.
7. Auch Setlisten der **privaten Bibliothek**.
8. Nur für den **privaten Rahmen**: Schalter wie bei den privaten Bibliotheken, vom Server durchgesetzt.

   | Stufe | Wirkung |
   |---|---|
   | **aus** (Vorgabe) | niemand; laufende Freigaben enden sofort |
   | **an** | alle, die Setlisten planen, auch für die eigene private Bibliothek |
   | **Organisationen entscheiden** | jede Organisation hat einen Schalter für ihre Admins (Gruppe → Verwaltung → „Organisation“, in 0.1.12 noch „Personen und Rollen“), Vorgabe **aus**. Für die private Bibliothek reicht es, wenn eine Organisation der Person es erlaubt |
9. Eigener Bereich auf der Zentrale: `/setlist`.

## Umsetzung
- **Steuerung:** das gemeinsame Blättern (`stage_sessions`), unverändert. `lib/guest_sets.js` reicht nur die Stelle weiter, und nur, wenn die Person führt, die freigegeben hat, und mit dieser Setliste. Mitglieder der Gruppe können derselben Bühne in der App folgen.
- **Texte:** Das Gerät schickt sie fertig berechnet mit (Fassung, Tonart, Ablauf; reine Noten als Text). Bemerkungen, Spielanweisungen und Tabulaturen gehen nicht mit. Beim Öffnen der Bühne schickt es Geändertes nach. Die Kopie liegt in `guest_sets` und verschwindet mit der Freigabe.
- **Akkorde:** Sind sie aus, kommen sie gar nicht erst in die Datenbank.
- **Adresse:** `<Zentrale>/setlist#<40 Zeichen>`. Der Teil hinter `#` geht nie als Adresse an einen Server; die Seite schickt ihn in der Kopfzeile `X-SSC-Guest`. Gespeichert ist nur eine Prüfsumme, die Adresse selbst kennt nur das Gerät, das freigibt. Je Gruppe eine Freigabe, eine neue ersetzt die alte.
- **Ende:** Zeit, Schalter, Setliste, Gruppe, Organisation und das Recht der Person werden bei **jeder** Anfrage geprüft. Offene Seiten erfahren es sofort und leeren sich; die Uhr läuft auch im Browser.
- **Gezeigt wird nur,** was die Gruppe noch hat: Ein entzogenes oder aus der Setliste genommenes Lied verschwindet.
- **Viele Gäste:** eigene Anfragegrenze (1000 je 10 s für Gäste an zwei Adressen). Beim Umblättern liest die Zentrale keine Texte. Im Lasttest mit 100 Gästen hinter einer Adresse (`last_gast.dart`) kommt Umblättern im Mittel nach 20 ms an, das Ende bei allen in 40 ms; auch 200 gehen.
- **Lange Lieder:** Zwischenstationen wie Cloudflare trennen stille Leitungen nach einigen Minuten. Die Seite verbindet sich dann von selbst neu und fragt nach dem Stand; öffentlich geprüft. Seit der Version nach 0.1.12 verhindert ein Lebenszeichen je Minute das Trennen.
- **Steuern ohne Netz:** Fehlt der Bühne beim Start die Verbindung, führt sie, sobald eine da ist.

## Grenzen
- Was geladen ist, lässt sich nicht sicher zurückholen (Bildschirmfoto). Wer die Seite ohne Netz neu lädt, sieht nichts mehr.
- Eine Sicherung der Zentrale, die während einer Freigabe läuft, enthält die Kopie der Texte.
- Wer die Adresse hat, kann sie weitergeben. Dagegen hilft nur, die Freigabe zu beenden und neu zu beginnen.
- Zwei Geräte derselben Person kann die Zentrale nicht unterscheiden: Führt die Person mit derselben Setliste auf dem zweiten, folgt die Anzeige diesem.
- Rechtlich nicht geprüft. Der Schalter macht nichts erlaubt; das sagen Einrichtung, Betreiberseite und die Seite in der App vor jeder Freigabe.
