# Wünsche nach 0.1.14

Von Thomas am 2026-12-29, am selben Tag freigegeben und **umgesetzt** in 0.1.15, siehe [Fortschritt](FORTSCHRITT.md) und [Entscheidungen](ENTSCHEIDUNGEN.md) 138 bis 144. Dazu kam: Transponieren über mehrere Oktaven. Der Text unten ist der Stand vor dem Umbau.

## 1. Noten erscheinen spät oder gar nicht (zuerst)
Beobachtung: Das Zeichnen dauert teilweise sehr lang, manchmal kommt es nach ein paar Sekunden, manchmal nie.

Verdacht aus `lib/core/notation/verovio_view_io.dart` (App-Repo), nach Wahrscheinlichkeit:
- Der kleine Server auf Port 8731, der die Notenseite ausliefert, wird einmal gestartet und nie wieder geprüft. Schließt iOS seinen Anschluss, während die App im Hintergrund ist, bleibt jede neue Seite leer. Scheitert schon der Start, merkt sich `_serverStarting` das für immer.
- Beendet iOS den Prozess der Webansicht (wenig Speicher), lädt sie niemand neu.
- Jede Notenansicht lädt das Zeichenprogramm (7 MB) neu, statt eine warme Ansicht weiterzuverwenden: erklärt die Sekunden.
- Es gibt weder Ladeanzeige noch Zeitgrenze noch „Nochmal versuchen“, und Fehler werden nicht angezeigt.

## 2. Abspielklang für Gesang
Vorgabe von Thomas: Gesangsstimmen klingen als **Klavier**, in den Einstellungen änderbar.
- Stelle: `playback_schedule.dart`, Gesang ohne Angabe ist fest Programm 52 (Chor).
- Importierte Stimmen gelten als Instrument, und Dateien nennen für Chor oft selbst Programm 52 bis 54. Die Einstellung muss auch diese erfassen, sonst wirkt sie bei MusicXML nicht. Gilt auch für Übespur und Audiodatei.

## 3. „Stimmen“ gibt es zweimal
- Reiter „Stimmen“ (`song_voices_tab.dart`): von Hand angelegte Stimmen, nur mit Dateien verknüpfbar.
- „Ansicht“ → „Stimmen zuordnen …“ (`parts_screen.dart`): die Spuren der Noten.

Thomas findet Spuren besser, weil eine MusicXML mehrere enthält. Vorschlag zum Klären: **ein** Reiter „Stimmen“, der die Spuren zeigt; Dateien (Aufnahme, PDF) hängen an einer Spur. Songs ohne Noten behalten von Hand angelegte Stimmen in derselben Liste. Kommen später Noten dazu, werden sie nach Namen zugeordnet, Unklares wird gefragt. In „Ansicht“ bleibt nur die Auswahl, was zu sehen ist. In den Migrationen der Zentrale kommen die Stimmen von Hand nicht vor; vor dem Umbau prüfen, ob sie wirklich nur auf dem Gerät liegen.

## 4. Deutsche oder internationale Schreibweise
Einstellbar, wie Töne, Akkorde und Tonarten heißen (H und B oder B und Bb).
- Nur die **Anzeige** ändert sich, gespeichert wird weiter international. Beim Lesen und Eingeben ist H schon teilweise bekannt (`harmony_text.dart`, `text_import.dart`).
- Betroffen: Akkorde (Text, Noten, PDF, Bühne, Gästeseite), Tonart und Kapo, Tonnamen beim Üben, Stimmgerät, Tonumfang, Editor.
- Zu klären: Moll als „Am“ oder „a“, „Fis“ oder „F#“, Oktaven „c'“ oder „C4“, was ausgegebene Dateien enthalten.

## 5. Beim ersten Start fragen
Schreibweise und Abspielklang in der Einführung (`onboarding_screen.dart`), mit Vorgabe und überspringbar. Wer die App schon nutzt, bekommt die Vorgaben ohne Nachfrage.
