# Party-Modus: mitsingen ohne App

Wunsch von Thomas am 2026-12-28. Noch nichts gebaut, noch kein freigegebener Plan.

## Vorgaben
1. Eine Gruppe gibt eine **Setliste für kurze Zeit** auf der Zentrale zum Mitlesen frei. Gäste sollen damit mitsingen können.
2. Die Anzeige zeigt immer **nur das aktuelle Lied**.
3. Das Gerät, das freigibt, **steuert** auch die Anzeige.
4. Bei schlechter Verbindung können Gäste **selbst zwischen den Liedern wechseln** und so auch sehen, was noch kommt.
5. Nur für den **privaten Rahmen** gedacht. Deshalb ein **Schalter wie bei den privaten Bibliotheken** (aus, an, Organisationen entscheiden).

## Was es schon gibt
- Gemeinsam blättern: Sammlung `stage_sessions` (ein Datensatz je Gruppe), in der App `live_stage.dart` und `follow_screen.dart`. Nur für angemeldete Mitglieder.
- Zugang ohne Konto mit geheimer Adresse: `calendar_links.js` (nur Prüfsumme gespeichert) und `read_keys.js` (ausdrücklich ohne Texte und Noten).
- Dreistufiger Schalter samt Betreiberseite: `lib/private.js`, `pages/operator.js`; Schalter der Organisation in der App unter „Personen und Rollen“.
- Eigene Seiten der Zentrale: `lib/pages.js`, `pages/`.

## Vor dem Bauen mit Thomas klären
- Vorgabe 2 und 4 greifen ineinander: Sehen Gäste beim Selberblättern alle Texte oder nur die Titel der nächsten Lieder?
- Was wird gezeigt: nur Text, auch Akkorde, auch Noten?
- Zugang: QR-Code mit geheimer Adresse, dazu eine kurze PIN?
- Dauer: Ende von selbst nach einigen Stunden, von Hand jederzeit?
- Songs, die in dieser Setliste nicht gezeigt werden sollen, einzeln ausnehmbar?
- Darf jede Leitung freigeben, auch Planer?

## Zu bedenken
- Liedtexte sind meist geschützt. Vorgabe aus, Hinweis vor jeder Freigabe, kein Anschein, der Schalter mache es erlaubt. Rechtlich nicht geprüft.
- Zum ersten Mal sind Inhalte ohne Konto lesbar: eigene Durchsicht der Rechte, `interfaces_test.dart`, Anfragegrenzen, `noindex`, kein Zwischenspeichern bei Cloudflare, Sperren wirkt sofort.
- Viele Gäste hängen im selben WLAN hinter einer Adresse: Lasttest wie `last50.dart`, eher mit 100.
- Schlechte Verbindung: Texte einmal laden und auf dem Gerät halten, die Steuerung schickt nur die Stelle. Was geladen ist, lässt sich nach dem Ende nicht sicher zurückholen.
- Datenschutzerklärung ergänzen, falls Zugriffe von Gästen gespeichert werden.
