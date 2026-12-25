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
| 9 | Zugriffsregeln ohne Verknüpfung über Mitgliedschaften: der Server führt je Person versteckte Felder `acc_…` | mit Regeln nach setDING-Art, erweitert um Freigaben je Gruppe, dauerte eine Seite bei 3000 Stücken und 100 Personen über 30 s, jetzt 60 ms (setDING selbst: 81 ms, dort gibt es keine Freigaben je Gruppe) |
| 10 | Erste Freigaben kommen mit dem Anlegen des Stücks (`share_groups`), nicht danach | ein Stück ist nie kurz für zu viele sichtbar |
| 11 | Ohne Angabe: Stücke von Verwaltern gehen an alle Gruppen, die einer Leitung an ihre Gruppen. Die App schickt immer eine Auswahl | verhält sich wie setDING, eine Leitung kann nie über ihre Gruppen hinaus freigeben |
| 12 | Entfernt: `arrangements` (ersetzt durch `song_versions`), Setlisten anderer Gruppen und gruppenübergreifende Spielstatistik | die beiden Letzten zeigen Daten fremder Gruppen und werden von der App nicht gebraucht |
| 13 | Feldweises Zusammenführen über `field_revs` je Datensatz; gleichzeitige Schreibvorgänge bekommen `409 stale` und werden wiederholt | setDING prüfte gegen den Stand vor der Transaktion, dabei konnte eine Änderung still verloren gehen |
| 14 | Eigene Noten einer Fassung liegen unveränderlich in `version_files`; Fassung und Verlauf verweisen darauf | Wiederherstellen braucht die alten Dateien, sonst gäbe es Dateikonflikte |
| 15 | Vorgabe für neue Fassungen: „Alle“ nur bei Band, sonst „Nur Leitung“; „Fest“ ist keine Vorgabe | eine neue Fassung, die sofort gesperrt ist, nützt niemandem |
| 16 | Erste Fassung einer Gruppe wird automatisch Standard; „kein Standard“ (= Original) bleibt wählbar | weniger Handgriffe |
| 17 | Migrationen ohne Rückweg | vor jedem Update läuft eine Sicherung, zurück heißt Wiederherstellen |
| 18 | App: eigene Datei-Ablage mit kurzen Schlüsseln (`<Bereich>/<Name>`), ein Bereich je Zentrale; im Browser in der Datenbank | absolute Pfade ändern sich auf iOS mit jedem Update; „Zentrale entfernen“ löscht genau einen Bereich |
| 19 | App: lokale `id` bleibt ein einzelner Schlüssel, zusätzlich eindeutig (`server_id`, `remote_id`) | erfüllt 4b, ohne jede Verknüpfung in der App umzubauen; auch zwei Zentralen aus derselben Sicherung stören sich nicht |
| 20 | Eigener Text und eigene Noten einer Fassung stehen so da, wie gespielt wird; die Transposition gilt nur für Inhalt vom Stück | sonst würde doppelt transponiert |
| 21 | Passt ein Ablauf nicht mehr zu Text oder Noten, wird er nicht angewendet, sondern gemeldet | nie still falsch |
| 22 | Notenänderung bei Stücken mit Originaldatei legt eine eigene Fassung an | das Original bleibt Hauptfassung |
| 23 | Browser-Tests laufen als `nobody` mit einem vorhandenen Chromium ohne dessen eigene Sandbox, nur gegen 127.0.0.1 | die Sandbox startet auf dem VPS nicht (AppArmor); es wird nur eigener Code geladen |
| 24 | Vor jedem Abgleich wird die Anmeldung geprüft; bei leerer Antwort ein zweites Mal | PocketBase behandelt eine abgelaufene Anmeldung wie einen Gast und liefert leere Listen – das darf nie wie „alles entzogen“ wirken |
| 25 | Ändern sich eigene Rechte oder Gruppen, wird die Organisation einmal ganz neu gelesen statt je Gruppe ein Merker geführt | einfacher und lückenlos; Dateien werden dabei nicht erneut geladen |
| 26 | Nicht sendbare Änderungen (gesperrt, gelöscht, kein Recht) werden zur eigenen Fassung bzw. eigenen Setliste, mit dauerhafter Meldung | nichts geht still verloren |
| 27 | Löscht jemand etwas, das inzwischen geändert wurde, wird das Löschen zurückgenommen und gemeldet | dito; im Papierkorb der Zentrale liegt Gelöschtes 30 Tage |
| 28 | Eigene Stücke, die von diesem Gerät eingestellt wurden, bleiben nach Entzug, Austritt oder „Zentrale entfernen“ als persönliches Stück | es war vorher das eigene Stück |
| 29 | „Wer darf ändern“ und „Standard“ einer Fassung: die spätere Wahl gilt, ohne Rückfrage | dafür lohnt kein Konflikt |
| 30 | Links, Audio und Video bleiben auf dem Gerät; abgeglichen werden Noten, PDF und Bilder | Konzept nennt nur Noten/Dateien bis 10 MB; Audio wäre schnell am Speicherlimit |
| 31 | Abgleich beim Start, nach Änderungen, bei Netzrückkehr und jede Minute; seit 0.1.3 zusätzlich Echtzeit, siehe 58 | der Minutenabgleich fängt alles auf, was die Echtzeit verpasst |
| 32 | http nur im eigenen Netz (private Adressen, `.local`), sonst nur https | Passwörter wären sonst mitlesbar |
| 33 | Einladung im Browser: Token steht hinter `#` | landet in keinem Server-Protokoll |
| 34 | „Meine Stimme“ fragt Singen und Spielen getrennt ab und zeigt immer an, was geöffnet wurde und wie sicher das ist | „Alt“ traf im Entwurf die Altblockflöte |
| 35 | Bibliothekare sehen Namen und Art aller Gruppen | sonst könnten sie Stücke nicht gezielt freigeben |
| 36 | Einrichtung nur mit Einmal-Code (12 Zeichen) aus dem Protokoll, nur solange der Server leer ist, einmalig | wer die Adresse zuerst findet, darf die Zentrale nicht übernehmen |
| 37 | Der Schlüssel für Einladungslinks entsteht beim ersten Start in `keys/`, außerhalb von Daten und Sicherungen; geht er verloren, lassen sich nur alte Links nicht noch einmal anzeigen | niemand muss einen Schlüssel erfinden |
| 38 | `SSC_SETTINGS_KEY` wird nicht automatisch gesetzt | sonst wäre eine Sicherung ohne den Schlüssel auf einem neuen Computer wertlos; das Risiko (Mailpasswort im Klartext in der Sicherung) steht in der Anleitung |
| 39 | Sicherung vor einem Update macht der Server selbst, sobald eine andere Version die Daten öffnet; die letzten drei bleiben | gleich für Docker, Linux, Mac und Windows |
| 40 | Compose-Datei öffnet Port 8090 im eigenen Netz; für öffentliche Server gibt es eine eigene Datei mit https | Laien brauchen im WLAN keinen weiteren Schritt; die App lehnt öffentliches http ab |
| 41 | Mac und Windows bekommen ein Startfenster statt eines Dienstes und kein signiertes Paket | Signaturen kosten Geld (nicht freigegeben); zum Ausprobieren reicht es |
| 42 | Mailversand über `SSC_SMTP_*` | sonst müsste jeder in die PocketBase-Verwaltung |
| 43 | setDING-Website-Anleitungen durch eigene Anleitung de/en ersetzt; Tests nutzen die echten Dateien aus `install/` | nur eine Quelle |
| 44 | Schriften (Lexend, Plus Jakarta Sans) liegen in der App, Ersatzschriften der Webversion auf der Zentrale | vorher lud die App sie von Google; Chinesisch, Japanisch und Koreanisch seit 0.1.3, siehe 57 |
| 45 | Kein automatisches Aufräumen verwaister Dateien auf dem Gerät | Dateien werden beim Löschen direkt entfernt; ein Aufräumer könnte bei mehreren Fenstern Daten treffen, der Nutzen ist klein |
| 46 | Installationsskript, Befehl `songsetcentral` und Startdateien seit 0.1.3 auch englisch, siehe 56 | |
| 47 | Lizenz der App: MIT mit Commons Clause; der Server bleibt MIT | Vorgabe: jeder darf sie installieren und verändern, auch kommerziell, aber nicht verkaufen |
| 48 | PDF-Ansicht mit `pdfrx` statt Syncfusion, `flutter_blue_plus` entfernt | beide verlangen je nach Nutzung eine Kauflizenz, das widerspräche Nr. 47 |
| 49 | Docker-Image baut GitHub Actions aus den Paketen der Veröffentlichung | kein Zugang mit Paketrechten auf dem VPS nötig; Image und Pakete haben denselben Inhalt |
| 50 | Impressum und Datenschutz sind zwei freiwillige Einstellungen (`SSC_IMPRINT_URL`, `SSC_PRIVACY_URL`), keine Texte im Programm | verantwortlich ist, wer die Zentrale betreibt; jeder verlinkt seine eigenen Seiten |
| 51 | „Konto löschen“ bietet beim einzigen Admin zwei Wege an: jemand anderen zum Admin machen oder die Organisation mit dem Konto schließen | wer allein in seiner Organisation ist, könnte sein Konto sonst nie löschen; Apple verlangt, dass es immer geht |
| 52 | Nach „Konto löschen“ bleiben die Daten auf dem Gerät als Bestand einer abgemeldeten Zentrale; abschaltbar. Ein neues Konto auf derselben Zentrale ersetzt sie, eigene Songs bleiben | Vorgabe; so ist nichts Fremdes als „eigenes“ Stück umetikettiert |
| 53 | Anpinnen bleibt auf dem Gerät (wie Favoriten), Archivieren ist ein Feld der Setliste (`archived`, Migration 1800400000) mit den vorhandenen Rechten und Konfliktschutz | keine neue Regel nötig; kennt eine ältere Zentrale das Feld nicht, bleibt das Archiv auf dem Gerät |
| 54 | Pausen und Ansagen sind Einträge vom Typ `text`; die Art steht in `icon` (`pause`, `talk`) | Apps bis 1.0.0 bewahren unbekannte Felder, und `icon` behält die Zentrale ohnehin. Ein anderer `type` hätte dort Scheinkonflikte ausgelöst |
| 55 | Eigenes Zieltempo und Stift-Anmerkungen liegen nur auf dem Gerät | Übeliste ist persönlich; Anmerkungen zuerst ohne Abgleich (Vorgabe) |
| 56 | Skripte sprechen Deutsch bei deutscher Systemsprache, sonst Englisch; `SSC_LANG` legt es fest. Startdateien gibt es unter beiden Namen, die alten bleiben | alte Anleitungen und Gewohnheiten stimmen weiter |
| 57 | Noto-Schriften für Chinesisch, Japanisch, Koreanisch (SIL OFL) liegen ganz auf der Zentrale: 12 MB in 563 Teilen, der Browser holt nur die gebrauchten | die früher genannten 50 MB waren überschätzt |
| 58 | Echtzeit ist nur eine Klingel: Die Meldung löst einen kleinen Abgleich aus (5 Anfragen statt 12), ihr Inhalt wird nie übernommen. Geräte warten verschieden lang (0,3–1,5 s); im Hintergrund ist die Leitung zu | Zusammenführen und Konflikte bleiben an einer Stelle; viele Geräte in einem WLAN bleiben unter der Anfragegrenze |
| 59 | Verlassen einer Seite mit ungespeicherten Eingaben fragt nach; Wischen wirkt dort nicht | seit dem Wischen vom Rand wäre Text sonst schnell verloren |
| 60 | Eine PDF wird beim Import ein eigener Song, benannt nach der Datei | einfachster Weg, viele Notenblätter auf einmal zu übernehmen; umkehrbar |
| 61 | Anmerkungen auf Noten hängen am Takt und gelten je Fassung und Auswahl der Stimmen | die Zeilen brechen auf jedem Gerät anders um; ein Strich an der falschen Note wäre schlimmer als keiner |
| 62 | Der Lauf vom 2026-12-25 abends heißt 0.1.3 | 0.1.2 war schon veröffentlicht und live; eine veröffentlichte Version wird nicht ersetzt |
| 63 | Akkorde gehören zum Stück, nicht zur Stimme, an der die Datei sie speichert | sie bleiben sichtbar, wenn die Gesangsstimme ausgeblendet ist; über einer transponierenden Stimme stehen sie, wie diese liest |
| 64 | Drei Reiter „ChordPro“, „Noten“, „Kombiniert“; „So lese ich“ und „Meine Stimme“ wählen, womit ein Song aufgeht. Beides bleibt auf dem Gerät | Vorgabe; ein Song, jeder sieht was er braucht |
| 65 | Zusammengeführt wird in eine eigene persönliche Fassung „Kombiniert“; sie wird nicht zur aktiven Fassung | beide Originalansichten bleiben normal nutzbar |
| 66 | Paare: gleicher Titel oder Dateiname und genau ein Gegenstück gelten als sicher. Alles andere steht zur Auswahl. Zwei Songs derselben Zentrale werden nicht vereinigt | ein Stück der Gruppe müsste sonst für alle gelöscht werden |
| 67 | Jede Silbe und jeder Akkord bekommt einen Abstand zur nächstbesten Stelle; ist er klein, wird markiert | „lieber einen Song mehr in die Liste“; Zahlen in ZUSAMMENFUEHREN.md |
| 68 | Silbentrennung aus tex-hyphen (Deutsch MIT, Englisch frei kopierbar), für Englisch zusätzlich Silbenzahlen aus dem CMU Pronouncing Dictionary (BSD) | englische Schreibung verrät die Silbenzahl nicht; ohne die Zahlen blieben Fehler unbemerkt |
| 69 | Akkorde einer Einleitung, die in den Noten fehlt, werden ausgelassen, ohne den Song auf die Liste zu setzen | es steht nichts Falsches in den Noten, und fast jede ChordPro-Datei hat eine Einleitung |
| 70 | Text in den Noten nutzt die mitgelieferte Schrift Tinos (SIL OFL) | der Notensatz rechnet mit den Breiten von Times; auf Geräten ohne Times stießen Silben aneinander |
| 71 | Noten werden als Bild in das PDF gesetzt, Schrift außerhalb von Latein ebenso | funktioniert für jede Schrift ohne große Schriftdateien und ohne fremde Server |
| 72 | Termine, Proben und Umfragen haben die Rechte von Setlisten: Leitung, Planer und Organisations-Admins schreiben, alle Mitglieder lesen. Antworten schreibt nur die Person selbst | wer den Auftritt plant, plant auch den Termin |
| 73 | Songs und Aufgaben einer Probe liegen als Liste in der Probe | wie die Einträge einer Setliste; ein Datensatz, ein Konfliktschutz |
| 74 | Bestehende Termine bleiben auf dem Gerät und können einzeln einer Gruppe gegeben werden | nichts wird ungefragt geteilt |
| 75 | Stift-Anmerkungen nutzen die vorhandene, private Sammlung `annotations`: je Strich zusammengeführt | geht schon mit einer Zentrale 0.1.3; Anmerkungen auf persönlichen Fassungen bleiben auf dem Gerät |
| 76 | „Ersetzen“ beim Import legt den bisherigen Inhalt als Fassung „Vor dem Ersetzen“ ab | nichts geht verloren |
| 77 | Listen lesen Songs ohne den Noteninhalt | bei 1000 Songs las sonst jede Änderung alle Noten neu |
| 78 | Tippen am Rand blättert auf der Bühne, die Mitte blendet die Bedienung ein und aus | Vorgabe „blättern per Tipp“; vorher schaltete jeder Tipp die Bedienung |
