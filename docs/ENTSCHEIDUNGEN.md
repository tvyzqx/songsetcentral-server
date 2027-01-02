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
| 79 | Aufnahmen und Links einer Gruppe liegen in einer eigenen Sammlung `song_media` (25 MB je Aufnahme), nicht bei den Dateien des Songs | ältere Apps hielten eine Aufnahme in `attachments` für ein Bild; so sehen sie sie gar nicht. Videos lehnen App und Zentrale ab |
| 80 | Pinnwand und Striche für alle schreibt nur die Leitung. Besetzung, Probenplan und gemeinsames Blättern dürfen auch Planer. Aufnahmen gibt, wer Fassungen anlegen darf | Vorgabe bzw. dieselben Rechte wie bei Setlisten und Fassungen; keine neue Rechteart |
| 81 | „Gelesen“ sehen nur die Person selbst und die Leitung | hilft beim Nachfragen, ohne dass sich Mitglieder gegenseitig kontrollieren |
| 82 | Zusammengeführte Noten kommen als Fassung mit Merkmal `joined` zur Gruppe und werden nie von selbst Standard | das Original bleibt, was alle zuerst sehen, bis die Leitung es ändert |
| 83 | Die Besetzung steht im Feld `cast`; bei Setlisten leitet die Zentrale daraus ihre vorhandene `lineup` ab | Aushilfen sehen so die Setliste, für die sie eingetragen sind, ohne zweite Rechteprüfung |
| 84 | Der Probenplan steht im eigenen Feld `plan` neben den Aufgaben | eine ältere App ändert Aufgaben, ohne Zeiten und Reihenfolge zu löschen |
| 85 | Kalender-Adresse: Die Zentrale speichert nur eine Prüfsumme und zeigt die Adresse einmal; eine neue sperrt die alte | wer die Datenbank oder eine Sicherung sieht, kennt keine Adresse |
| 86 | Ausnahme von 58: Beim gemeinsamen Blättern wird der Inhalt der Echtzeit-Meldung direkt genutzt (`stage_sessions`, ein Datensatz je Gruppe, nie auf dem Gerät gespeichert) | Umblättern darf nicht auf einen Abgleich warten; es gibt nichts zusammenzuführen |
| 87 | Klänge erzeugt die App selbst (einfache Töne) statt aus einer Klangdatei | im Repo lag nie eine Klangdatei, das Abspielen war deshalb stumm; eine gute freie Datei wäre 30 MB groß |
| 88 | Übespur als WAV, einkanalig, 24 kHz | geht auf jedem Gerät ohne zusätzliches Paket; 3 Minuten sind rund 9 MB |
| 89 | Die Stimmung des Instruments (B, Es, F, A) gilt für das ganze Gerät, nicht je Song | sie gehört zur Person, nicht zum Stück |
| 90 | Beschnitt und Reihenfolge von PDF-Seiten gelten auf der Bühne und im Liederheft, nur auf diesem Gerät | die Datei bleibt unverändert, und Striche sitzen weiter richtig |
| 91 | Unsichere Textzeilen beim Import: Der Song wird mit dem besten Vorschlag angelegt und steht unter „Bitte ansehen“ | nie still geraten, aber auch kein abgebrochener Import |
| 92 | Fotos werden ohne neue Kompression in das PDF gelegt; Drehen und Beschnitt sind Angaben im PDF | keine Qualitätsverluste, schnell, kein neues Paket |
| 93 | Erinnerungen werden bei jeder Änderung komplett neu geplant und sind anfangs aus | so bleibt nie eine veraltete stehen; Vorgabe |
| 94 | Vollsicherung als ZIP. Zurückspielen ergänzt nur, was fehlt; „Alles ersetzen“ ist eine zweite, abgefragte Möglichkeit. Dateien, die die Zentrale hat, sind nicht enthalten; Passwörter und Anmeldungen nie | Vorgabe „ohne vorhandene Daten zu überschreiben“; die Dateien kommen nach dem Anmelden von selbst wieder |
| 95 | Vorschläge für die nächste Setliste: oft gespielt mal Tage seit dem letzten Mal; der letzte Abend steht hinten | leicht zu verstehen und ohne weitere Angaben möglich; Zahl und Datum stehen dabei |
| 96 | Tastenkürzel nur mit Strg, ⌘ oder Alt, dazu F1 und Escape. Sie drücken den Knopf gleichen Namens auf der Seite | einzelne Buchstaben stören beim Schreiben und mit Sprachsteuerung; jede neue Seite kann es ohne weiteren Code |
| 97 | Nach einer Echtzeit-Meldung fragt die App nur noch die betroffenen Sammlungen ab (1 bis 6 statt 15 Anfragen) | 50 Personen im selben WLAN sind für die Zentrale eine einzige Adresse |
| 98 | Anfragegrenzen: Angemeldete bekommen eigene, höhere (3000 je 10 s, 500 neue Einträge je 5 s); für Gäste bleiben die alten, Konten anlegen 20 statt 5 je Minute. Geänderte Grenzen fasst das Update nicht an | im Lasttest mit 50 Personen hinter einer Adresse lehnte die Zentrale sonst 60 von 100 gleichzeitigen Antworten ab |
| 99 | Die Zentrale liefert die Web-App fertig gepackt aus und verbietet Zwischenspeichern ohne Rückfrage (`private, no-cache`) | 5,5 statt 15 MB beim ersten Aufruf ohne vorgeschalteten Server; Cloudflare setzte sonst vier Stunden, und eine alte App träfe auf neue Dateien |
| 100 | Auf der Bühne wird nur gezeichnet, wenn sich etwas bewegt | sie zeichnete dauernd 60 Bilder je Sekunde, auch im Stillstand; das kostete Akku |
| 101 | Der Kapo ändert nur die Griffe, nie Klang oder Tonart. Er bleibt je Song auf dem Gerät | Wahl von Thomas; so rechneten Bühne und Noten schon |
| 102 | Ein Song öffnet in seiner eigenen Tonart, außer es gibt eine Fassung: dann mit der zuletzt gewählten. Transponieren wird nicht gemerkt, lässt sich aber als eigene Fassung speichern | Vorgabe von Thomas; nichts ändert sich unbemerkt |
| 103 | Trennlinien und Sprung nur bei Sortierung nach Titel oder Interpret. Ä steht bei A, Zeichen am Anfang zählen nicht, Zahlen stehen am Ende, Songs ohne Interpret zuletzt | bei „Zuletzt bearbeitet“ hätten Buchstaben keinen Sinn |
| 104 | Keine Buchstabenleiste am Rand, sondern Trennlinie und Knopf | Wahl von Thomas; nimmt der Liste keinen Platz |
| 105 | Ablauf und Höchstzahl einer Einladung fragt die App nur bei einer Zentrale ab 0.1.6 | ältere übergehen die Angaben still; die App verspräche etwas Falsches |
| 106 | Prüfliste Server B bis E: keine weitere Kopie der Sicherungen, Protokoll 90 Tage, Anmelde-Mail bleibt, Schlüssel für Webseiten anfangs aus | Wahl von Thomas am 2026-12-26 |
| 107 | Jeder Song einer Setliste bekommt beim Hinzufügen eine eigene Fassung. Sie beginnt so, wie der Song gerade gespielt wird | Vorgabe von Thomas; Änderungen für einen Auftritt berühren die Bibliothek nicht |
| 108 | Die Fassung trägt nur das Kennzeichen `in_set`; zu welcher Setliste sie gehört, sagt deren Eintrag | ein einziger Verweis kann sich nicht widersprechen, und die Reihenfolge beim Abgleich ist egal |
| 109 | Setlisten-Fassungen ändert, wer die Setlisten der Gruppe bearbeitet, auch Planer in Chören. Sie werden nie Standard der Gruppe | Wahl von Thomas; sonst öffnete die Bibliothek mit der Fassung eines Auftritts |
| 110 | Der Kapo gehört als Vorgabe zur Fassung; wer anders spielt, stellt ihn auf dem eigenen Gerät um (ergänzt 101) | Vorgabe von Thomas: einmal einstellen, alle beginnen damit |
| 111 | Vorhandene Einträge werden nicht umgewandelt; sie bekommen ihre Fassung beim ersten Öffnen | die App ist noch nicht in Benutzung, das macht am wenigsten Arbeit |
| 112 | Striche auf den Noten gelten auch in der Setliste, solange deren Fassung keine eigenen Noten hat | sonst wären sie beim Auftritt weg |
| 113 | Fassungen, die keine Setliste mehr nennt, löscht die Zentrale nach 30 Tagen endgültig | so lange lässt sich eine Setliste aus dem Papierkorb holen |
| 114 | Gleiche Lieder werden gebündelt, nicht vermischt; jede Ausgabe bleibt sichtbar. Beim Verlassen einer Gruppe wählt man Kopien, Vorgemerktes bleibt immer ([Konzept](GLEICHE-LIEDER.md)) | Vorgabe von Thomas: nichts Verstecktes, das man später hervorholen muss |
| 115 | Wer entfernt wird, behält keine Kopien, auch nichts Vorgemerktes | eine Gruppe muss ihre Noten zurückziehen können |
| 116 | Persönliche Songs lassen sich über eine Zentrale abgleichen, wenn Betreiber **und** Person es einschalten; Vorgabe aus, ohne Verschlüsselung ([Konzept](MEINE-BIBLIOTHEK.md)) | Vorgabe von Thomas: privat bequem, Vereine schalten es nicht ein |
| 117 | Eine private Bibliothek ist eine eigene Organisation mit einem Mitglied, keine Gruppe im Verein | Admins und Bibliothekare sähen sonst alle Stücke |
| 118 | „Private Bibliotheken“ hat drei Stufen: aus (Vorgabe), an, Organisationen entscheiden; dort je Organisation ein Schalter für Admins, Vorgabe aus. Eine Erlaubnis reicht (ergänzt 116) | Vorgabe von Thomas; ein Betreiber mit vielen Vereinen muss nicht für alle entscheiden |
| 119 | Fällt die Erlaubnis weg, bleiben 30 Tage zum Lesen und Abgleichen; sofort löschen kann nur der Betreiber | Vorgabe von Thomas; niemand verliert etwas durch den Schalter eines anderen |
| 120 | Je Gruppe legt die Leitung fest, ob beim Verlassen Kopien bleiben dürfen: Band ja, sonst nein. Bei Nein zählen auch frühere Vormerkungen nicht (schränkt 114 ein) | Vorgabe von Thomas; Chöre und Vereine haben die Noten oft nur geliehen oder gekauft |
| 121 | Je Gruppe ein Hinweis „Darfst du das teilen?“ beim Weitergeben: Band aus, sonst an | Vorgabe von Thomas |
| 122 | Private Bibliothek und Bündeln entstehen zusammen, nicht nacheinander; die Schalter erscheinen erst mit der Funktion | Wahl von Thomas; ein Schalter ohne Wirkung nützt niemandem |
| 123 | Ein privater Song und seine Ausgabe in einer Gruppe sind automatisch gebündelt und werden zusammen gepflegt; Änderungen anderer übernimmt man mit einem Tipp | Vorgabe von Thomas: eigene Lieder nicht verlieren, nichts doppelt pflegen |
| 124 | Ein eigener Song bleibt beim Weitergeben immer bei der Person, auch ohne private Bibliothek; die Gruppe bekommt eine gebündelte Ausgabe | Vorgabe von Thomas: nichts soll aus den eigenen Songs verschwinden |
| 125 | Der Schalter je Gruppe heißt „Eigene Kopien erlauben“ und gilt jederzeit, nicht nur beim Verlassen; die Leitung darf immer (erweitert 120) | Wahl von Thomas; über das Song-Menü ließ sich der Schalter sonst umgehen. Verhindern lässt sich Kopieren technisch nicht, wer lesen darf, kann exportieren |
| 126 | „Mitsingen für Gäste“ ([Konzept](PARTY-MODUS.md)): alle Texte beim Öffnen geladen, Gäste blättern jederzeit selbst; nur Text, Akkorde zuschaltbar; QR-Code ohne PIN; 6 Stunden, wählbar bis 24; Lieder einzeln abwählbar; auch aus der privaten Bibliothek | Wahl von Thomas am 2026-12-28 |
| 127 | Freigeben dürfen Leitung und Planer, wie beim gemeinsamen Blättern | Wahl von Thomas |
| 128 | Die Texte schickt das Gerät, das freigibt, fertig berechnet; die Zentrale hält eine Kopie bis zum Ende der Freigabe | Fassung, Tonart, Ablauf und Text aus Noten kann nur die App berechnen; ein zweites Rechenwerk auf der Zentrale würde irgendwann abweichen |
| 129 | Der geheime Teil der Adresse steht hinter `#` und kommt in einer Kopfzeile (wie 33) | landet in keinem Protokoll von Zentrale, Caddy oder Cloudflare |
| 130 | Alles, was eine Freigabe beendet, wird bei jeder Anfrage geprüft; Meldungen an offene Seiten kommen dazu | eine verlorene Meldung darf nichts offen lassen |
| 131 | Die App merkt sich den Schalter der Organisation nicht, sondern fragt ihn auf der Seite „Organisation“ ab | kein neues Datenbankschema für einen seltenen Handgriff |
| 132 | Image und Linux-Dienst setzen `GOMEMLIMIT=384MiB` (Zielwert, keine Grenze) | ohne ihn brauchte die Zentrale bei 100 gleichzeitigen Gästen 660 statt 420 MB, und sie antwortete nicht schneller |
| 133 | Notendateien je Stimme kommen in das eine Notenblatt des Songs, nicht als getrennte Blätter; bei anderer Tonart bietet die App das Anpassen an | Wahl von Thomas am 2026-12-29; so klingen, transponieren und duplizieren alle gemeinsam |
| 134 | Klang: kleine Auswahl aus Fluid R3 GM (MIT), rund 11 MB, statt GeneralUser GS (32 MB) | Wahl von Thomas; der Autor von GeneralUser GS kennt die Herkunft nicht aller Klänge. Der Chor ist im Original bis 34 Cent verstimmt und wurde berichtigt |
| 135 | Der Tonpuffer bleibt bei 2048 Abtastwerten | das Metronom startet jeden Schlag einzeln am Pufferanfang, ein doppelter Puffer machte es hörbar ungleichmäßig |
| 136 | Bühne ab Tablet-Größe: Spalten und Schriftgröße automatisch, umstellbar auf 1, 2 oder 3 | Wahl von Thomas |
| 137 | Schlüssel nach Tonlage: in Übungen immer, in Songs nur auf Wunsch und nur für die Person | Wahl von Thomas; das Blatt soll sonst aussehen wie bei den anderen |
| 138 | Die Stimmen eines Songs sind die Spuren der Noten, ein Reiter statt zweier Listen; vorhandene Stimmen von Hand bleiben mit ihren Dateien, neue ohne Noten gibt es nicht mehr | Thomas am 2026-12-29: zwei gleiche Strukturen braucht es nicht |
| 139 | „Meine Stimme“ aus den Einstellungen gilt auch in Gruppen, solange dort nichts anderes steht | Beim Üben soll sich nur die eigene Spur öffnen, ohne sie je Gruppe einzutragen |
| 140 | Deutsche Schreibweise heißt nur H und B; gespeichert, eingegeben und ausgegeben wird international, im Editor steht ein Hinweis | Wahl von Thomas: Die App gibt es weltweit, es braucht einen Standard; PDF und Gästeseite zeigen, was man selbst sieht |
| 141 | Neue Nutzer mit deutscher App haben „Deutsch“ vorgewählt, bestehende behalten international | Wahl von Thomas |
| 142 | Gesang klingt als Klavier, auch wenn die Datei Chorklang nennt | Wahl von Thomas; der Chorklang ist zum Nachsingen ungeeignet |
| 143 | Transponieren bis drei Oktaven statt 11 Schritten; ab einer Oktave folgt der Schlüssel von selbst | Thomas wollte mehrere Oktaven mit Grenze; drei reichen von der höchsten zur tiefsten Stimme. Zentralen vor 0.1.15 bekommen die gleiche Tonart ohne Oktave |
| 144 | Eigener kleiner Server für die Notenseite statt dem des Plugins | Der wartet ewig, wenn sein Port belegt ist, und niemand merkt, wenn iOS ihn schließt |
| 145 | Der Betreiber verwaltet auf `/operator`, die Organisation in der App; ein normales Konto bekommt keine Betreiberrechte ([Konzept](VERWALTUNG.md)) | Wahl von Thomas am 2026-12-29; wer ein Handy findet, soll nicht alle Organisationen löschen können |
| 146 | Der Betreiber sieht Namen, E-Mail-Adressen und Rollen, aber keine Titel, Texte oder Termine; private Bibliotheken bleiben Zahlen (ändert „nur Zahlen“ von vorher) | Wahl von Thomas; Rechte lassen sich ohne Namen nicht ändern |
| 147 | Keine Frage nach der Nutzungsart, überall dieselbe Oberfläche | Wahl von Thomas |
| 148 | Kopieren in die eigene Bibliothek auf drei Ebenen: Betreiber, Organisation, Gruppe; die obere sticht, „Nirgends“ gilt auch für Leitungen (erweitert 125) | Wahl von Thomas; Vorgabe bleibt, wie es war |
| 149 | Die Zentrale schickt der App nur das Ergebnis (`copies_rule`) | eine App, die Ebenen nachrechnet, würde irgendwann abweichen |
| 150 | Gleichnamige eigene Songs werden beim Kopieren einmal gesammelt gefragt; Verbinden überschreibt nichts | schließt die Lücke „gleiche Songs ohne gemeinsame Herkunft“ für diesen Weg |
| 151 | Übungen haben eine Atempause (keine, 2 oder 4 Schläge; Vorgabe Gesang und Flöte 2, sonst keine), darin leise der nächste Anfangston, abschaltbar; der Takt wird auf volle Schläge aufgefüllt, eingezählt wird immer mit vier Schlägen | Wahl von Thomas; ein ganzer Takt Vorzähler wäre bei elf Schlägen zu lang |
| 152 | Die Geläufigkeitsübungen laufen in Achteln | ihr Notenwert war unbekannt geschrieben und klang wie Viertel; Sechzehntel wären zum Mitsingen und Erkennen zu schnell |
| 153 | „Verstehen“: erst „Was klappt nicht?“, dann Lernwege; Karten für zwei Minuten, im Paket, ohne Internet, in einer Quelle für beide Sprachen (App-Repo `tool/learn`) | Wahl von Thomas; wer ein Problem hat, weiß oft nicht, wie es heißt |
| 154 | Aussagen zur Gesundheit nur nach Fachquellen: Heiserkeit über vier Wochen zum Arzt (AAO-HNSF 2018), 85 dB für 8 Stunden, je 3 dB halbe Zeit (NIOSH), Räuspern und Flüstern belasten (NIDCD, Johns Hopkins) | wer der App folgt, darf sich nicht schaden |
| 155 | Das Stimmgerät hat eine eigene Messung (`tuner_pitch.dart`), das Mitsingen behält die schnelle | die schnelle erkennt unter 43 Hz nichts, die tiefe E-Saite eines Basses hat 41 Hz |
| 156 | Das Stimmgerät hat in hell und dunkel dieselbe dunkle Anzeige mit Zeiger oder Streifen; jeder Zustand steht auch als Wort da | Wahl von Thomas: beide Ansichten, farbig |
| 157 | Referenztöne des Stimmgeräts sind berechnet, nicht aus den Instrumentklängen | die sind nur auf 15 Cent genau |
| 158 | Notenseite: oben steht, was zu sehen ist (Tonart, Stimmen, Ansicht), unten mit Wort, was man damit tut | Wahl von Thomas; vorher lag fast alles hinter einem Blatt |
| 159 | Ein Tipp in die Noten merkt den Takt für „Abspielen“; spielt es schon, springt er dorthin | Wahl von Thomas; ohne laufende Musik startet ein Tipp nichts, damit man beim Lesen nicht aus Versehen Ton auslöst |
| 160 | Mitsingen und Übungen zeigen echte Noten mit zartem Balken für die Dauer; der Schlüssel folgt der Tonlage und bleibt je Lied gleich | Wahl von Thomas; ein Wechsel mitten im Lied würde die Linien unter der Stimme verschieben |
| 161 | Die Umrisse der Notenzeichen stammen aus der Schrift Leipzig (OFL), die Verovio mitbringt | gleiche Zeichen wie auf der Notenseite |
| 162 | Das Mitsingen misst alle 1024 Samples die neuesten Töne, gehalten wird nach Zeit statt nach Anzahl der Stücke | vorher hing die Verzögerung von der Stückgröße des Geräts ab |
| 163 | In der Bibliothek ist der Titel die Auswahl, wessen Songs man sieht | Wahl von Thomas; spart eine Zeile |
| 164 | Die eigene Stimme liegt beim Mitsingen vor allen Noten und bleibt zu sehen, auch wenn der Ton falsch ist; Aussetzer bis 0,3 s werden überbrückt | Wunsch von Thomas; Konsonanten haben keine Tonhöhe und rissen Lücken |
| 165 | Das Band folgt einer eigenen ruhigen Uhr, die sich dem Ton sanft nähert, statt der Abspielstelle je Bild | die Abspielstelle kommt in Stufen, das sah nach Ruckeln aus |
| 166 | Die Verzögerung des Tons stellt die Person ein (Regler, Probe, Mittippen), je Gerät | Wahl von Thomas; die App kann nicht messen, wann der Ton am Ohr ankommt |
| 167 | Nach dem Spulen durch Ziehen geht es sofort weiter, ohne Vorzähler | Wahl von Thomas |
| 168 | Ein Song hat genau eine Original-Tonart; Halbtöne zählen immer von dort, auch in einer Fassung, Zurücksetzen führt zur Fassung | Wahl von Thomas; vorher hieß in einer Fassung auch deren Tonart „Original“ |
| 169 | Fassungen und Original stehen im Blatt „Tonart“, auch bei ChordPro, aber nicht in Setlisten | in einer Setliste hat jeder Song schon seine eigene Fassung |
| 170 | „Mein Instrument steht in“ heißt „Für Blasinstrumente“ und ist zugeklappt, mit Beispielen | Wahl von Thomas; für alle anderen war es unverständlich |
| 171 | Eigene Stimme im Kopfhörer nur mit Kabel, bei Bluetooth gesperrt mit Hinweis; nativ gebaut, mit Begrenzer | Wahl von Thomas; Bluetooth kommt viel zu spät, über den Lautsprecher würde es pfeifen, über Dart wäre es zu langsam |
| 172 | Die Datenbank im Browser bleibt in 0.1.17 bei drift 2.33.0 und sqlite3 3.3.2, der Fehler beim Neuladen ist bekannt und offen ([Untersuchung](BROWSER-DATENBANK.md)) | drift 2.34.4 ließ den Abgleich hängen, 2.35.2 war im Browserlauf unzuverlässiger als der alte Stand; ein größerer Umbau gehört in eine eigene Version |
| 173 | Die App enthält keine Beispiellieder mehr | Wunsch von Thomas; so gehört jedes Lied in der App der Person, die es eingefügt hat |
| 174 | Angaben zur App sind feste Seiten auf t-velope.cc; Angaben des Betreibers liegen auf seiner Zentrale, die App lädt sie und kennzeichnet sie immer als nicht von ihr | Wunsch von Thomas; niemand soll beide verwechseln |
| 175 | Rechtstexte schreibt der Betreiber auf `/operator`, mit Vorlagen für private Zentralen mit eigenen und freien Liedern; Platzhalter in eckigen Klammern werden abgelehnt; `SSC_…_URL` geht weiter, ein Text hat Vorrang | ohne eigene Homepage nutzbar, und eine unausgefüllte Vorlage wird nie veröffentlicht |
| 176 | Neue Konten stimmen den Nutzungsbedingungen zu, vorhandene werden gebeten; niemand wird ausgesperrt | ältere Apps kennen die Frage nicht |
| 177 | Meldungen gehen an den Betreiber, nicht an die Gruppe; Sperren legt in den Papierkorb, zurückholen kann dann nur er | wer etwas meldet, muss sich nicht mit der Leitung anlegen |
| 178 | **Ersetzt durch 210.** „Gruppen“ gibt es nur mit verbundener Zentrale; ohne stehen eigene Termine, Proben und Umfragen auf Home unter „Planung“ | Wunsch von Thomas; private Termine sollen erreichbar bleiben |
| 179 | Eigene Stimme im Kopfhörer: Vorgabe 0 statt 6 dB, höchstens +12 statt +24 dB, Warnung vor dem ersten Mal | Schutz des Gehörs |
| 180 | Der Hinweis „Darfst du das teilen?“ steht in jeder Gruppe, auch in Bands; die Leitung kann ihn abschalten | Bands teilen genauso geschützte Lieder |
| 181 | Vorgaben von Thomas stehen als Vertrag in [VERTRAG.md](VERTRAG.md) und im App-Repo, jede Zusage mit Grund und schützendem Test | Wunsch von Thomas; spätere Entwicklung soll nichts davon kaputt machen |
| 182 | Das Postfach lässt sich auf `/operator` eintragen; gespeichert wird erst nach einer Testmail, das Passwort kommt nie zurück, die Konfiguration hat Vorrang | Wahl von Thomas; ein falsches Postfach würde sonst neue Personen aussperren |
| 183 | Mit Postfach bestätigen neue Konten ihre Adresse per Link, abschaltbar; ohne geht es wie bisher. Es zählt der Zeitpunkt, ab dem das gilt, Konten von vorher bleiben | Wahl von Thomas; auch bei Zentralen, die schon ein Postfach haben, sperrt das Update niemanden aus |
| 184 | Den Nutzungsbedingungen wird auf der Seite hinter dem Link zugestimmt, in der App dann nicht noch einmal | Wahl von Thomas; die Zustimmung gehört zu einer geprüften Adresse |
| 185 | Nachweis: Konto, Fassung samt Wortlaut, Zeitpunkt, Weg; keine IP-Adresse; mit dem Konto gelöscht | Wahl von Thomas |
| 186 | Aus SongSetCentral wird **Songvelope**, umbenannt ist alles Sichtbare; Kennungen, Befehl, Ordner, Paketnamen und Datenbank bleiben | Wahl von Thomas am 2026-12-31: im App Store gibt es eine fremde App „SongSet“; so laufen TestFlight und Zentralen mit ihren Daten weiter |
| 187 | PDF und Bilder sind eine vollwertige Notenansicht; ein Song nur aus Seiten öffnet gleich die Bühne, in den Farben des Originals | Wahl von Thomas; Vorbild forScore, übernommen sind Ideen, keine Gestaltung |
| 188 | Fotos: iOS nimmt den Dokumentenscanner des Systems, eigener Code ohne Paket; bei mehreren Bildern fragt die App einmal, ob sie ein Stück sind | Wahl von Thomas |
| 189 | Dateinamen mit Strich: einmal für alle fragen, was der Interpret ist | aus dem Namen ist es nicht zu erkennen; Wahl von Thomas |
| 190 | Liederbuch teilen: jeder Song bekommt ein eigenes kleines PDF, das Buch bleibt | Songs lassen sich so einzeln teilen und offline laden; Wahl von Thomas |
| 191 | Stift auch auf der Bühne, mit eigenem Knopf; solange er an ist, blättert ein Tipp nicht | sonst blättert man beim Zeichnen; Wahl von Thomas |
| 192 | Stempel, Text und Breiten liegen in `annotations` unter der Ebene `pdf+`, Seiteneinstellungen unter `page` | ältere Apps lassen unbekannte Ebenen in Ruhe, die Zentrale braucht keine Änderung |
| 193 | Seiteneinstellungen gehören der Person und gehen auf ihre Geräte, nicht an die Gruppe; der spätere Stand gilt | Wahl von Thomas |
| 194 | Umzug aus forScore mit PDFs, CSV und 4SS, erst nach einer Übersicht; keine Sicherungen (4SB), keine Bewertungen und Schwierigkeit | CSV und 4SS sind lesbar belegt; das Format 4SB ist nicht dokumentiert, die Stufen passen nicht sicher zusammen |
| 195 | Nicht gebaut: Gesten mit dem Gesicht, zwei Geräte als Doppelseite, Notenerkennung mit KI | viel Aufwand, wenig Nutzen |
| 196 | Akkorde im Text sind klingend, der Kapo des Originals steht als `{x_capo: n}` im Text; Griffe aus dem Netz (`{capo: n}`) rechnet der Import um, der Export schreibt wieder Griffe | Wahl von Thomas; so stimmt die Tonart, ältere Apps lassen die Zeile in Ruhe, und die Zentrale braucht keine Änderung |
| 197 | Bei vorhandenen Songs rechnet nichts von selbst um; der Knopf „Das sind schon Griffe“ macht es, mit Rückweg | ob es Griffe sind, ist nicht sicher zu erkennen |
| 198 | Fehlen Titel oder Interpret nach dem Import, fragt die App; „Später“ ist erlaubt | Wahl von Thomas; bei Volksliedern gibt es keinen Interpreten |
| 199 | Akkordtext aus PDFs wird auf dem Gerät gelesen, das PDF bleibt am Song; Noten bleiben Seiten | Wahl von Thomas; nichts verlässt das Gerät |
| 200 | Tabulatur unter den Noten: Melodie und Akkordgriffe, Bünde berechnet, wenn die Datei keine hat; Gitarre, Bass (Grundtöne statt Griffe) oder Ukulele; nur Ansicht | Wahl von Thomas; hilft beim Verbinden von Griff und Note, ohne die Noten zu ändern |
| 201 | Neues Symbol immer auf Creme, auch in der roten Kopfzeile und im Dunkeln | Wahl von Thomas; das halbe Logo ist rot |
| 202 | App, Zentrale, Mails und Betreiber-Anleitungen gibt es auch auf Spanisch (tú), Französisch (vous) und Italienisch (tu); Glossar in `docs/SPRACHEN.md` der App | Auftrag von Thomas, der in dieser Sitzung nicht gefragt werden wollte; 202 bis 209 sind deshalb Vorschläge, die schon umgesetzt sind. Übersetzt hat eine KI, kein Muttersprachler hat es gelesen; das steht in den Anleitungen dabei |
| 203 | „Do Re Mi“ ist eine dritte Schreibweise der Tonnamen; Vorgabe bleibt auch in diesen Sprachen C D E, die Einführung fragt danach | Akkorde stehen dort oft als Buchstaben. Die Quellen dazu sind dünn: [MuseScore fr](https://musescore.org/fr/manuel/symboles-daccords), [MuseScore it](https://musescore.org/it/manuale/sigle-accordali), [dCode](https://www.dcode.fr/notation-accords-guitare). Gespeichert wird weiter international (140) |
| 204 | Rechtstexte werden nicht übersetzt: feste Seiten der App, Texte der Betreiber und Vorlagen bleiben deutsch und englisch, nur der Rahmen steht in der Sprache des Besuchers | es gibt keinen Anwalt; so bleibt klar, welcher Wortlaut gilt, und `terms_versions` und Vertrag bleiben unverändert |
| 205 | Fehlt ein Text in der gefragten Sprache, kommt Englisch, sonst was da ist | wer weder Deutsch noch Spanisch spricht, kommt damit am weitesten |
| 206 | Die App nennt der Zentrale ihre Sprache (`Accept-Language`); ohne bekannte Sprache bleiben Mails zweisprachig deutsch und englisch | vorher fragte die App immer auf Englisch, und jede von ihr ausgelöste Mail kam englisch |
| 207 | Alte App an neuer Zentrale und umgekehrt: Eine Zentrale ohne die neuen Sprachen antwortet englisch; keine Migration | das Sprachfeld des Kalender-Links fasst die neuen Kürzel schon |
| 208 | Installationsskripte sprechen weiter Deutsch und Englisch (56); `check` und `diagnose` alle fünf Sprachen | die Skripte laufen einmal, die Befehle immer wieder |
| 209 | Silbentrennung unter Noten, Store-Bilder und die Einreichung im Store nicht in den neuen Sprachen | eigene Regeln je Sprache nötig; die Store-Texte liegen als Entwurf bereit |
| 210 | Gruppen gibt es immer, ohne Zentrale nur lokal auf diesem Gerät, ohne Mitglieder und Einladungen (Vertrag A8 der App geändert) | Entscheidung von Thomas vom 2027-01-01; wer mehrere Bands hat, will ordnen, ohne eine Zentrale zu betreiben |
| 211 | Ein Song liegt einmal in der Bibliothek und kann in mehreren lokalen Gruppen sein; keine Kopien | sonst pflegt man jede Änderung mehrfach |
| 212 | Lokale Gruppen liegen in eigenen Tabellen, nicht unter den Gruppen der Zentralen; ihre Kennung wird nie an den Abgleich gegeben | so kann nichts davon versehentlich das Gerät verlassen |
| 213 | Sie gehen nicht mit der privaten Bibliothek auf andere Geräte, aber mit „Alles sichern“; die App sagt das | ein Abgleich bräuchte eine Änderung an der Zentrale |
| 214 | Zeigt die Bibliothek eine lokale Gruppe, kommen neue Songs hinein; ein Haken auf der Seite sagt es und lässt sich abwählen | von Thomas gewählt; man sieht den neuen Song sonst nicht |
| 215 | Kommt eine Setliste in eine lokale Gruppe, bietet die App ihre fehlenden Songs an, statt sie ungefragt aufzunehmen | von Thomas gewählt |
| 216 | Umfragen gehören nicht in lokale Gruppen | niemand außer einem selbst könnte antworten |
| 217 | Jede Auswahl von Gruppen hat dieselben Überschriften: erst „Auf diesem Gerät“ mit Handysymbol, dann jede Zentrale mit Wolke; in einer Zeile „Gruppe · Ort“ | zwei Zentralen können gleichnamige Gruppen haben |
| 218 | „Auf eine Zentrale übertragen“ gibt Kopien: Songs als Ausgabe, Setlisten als Kopie. Hier bleibt alles; gleichnamige Setlisten dort sind abgewählt, Termine gehen nicht mit | ein zweites Mal überträgt nur, was neu ist; Termine hätten dort Zusagen und Besetzung |
| 219 | Ein Tipp auf einen Akkord zeigt den Griff; auf der Bühne ist es langes Drücken | von Thomas gewählt; ein Tipp blättert dort |
| 220 | Griffe gibt es für 14 Instrumente, auch Streicher und Akkordeon, dazu Linkshänder und die üblichen anderen Stimmungen. Sie werden aus der Stimmung berechnet, Gitarre und Ukulele beginnen mit bekannten Griffen | von Thomas gewählt; berechnet passt jeder Akkord, und das alte Paket entfällt |
| 221 | Instrumente ohne Kapo (Bass, Klavier, Akkordeon, Streicher) zeigen den klingenden Akkord, die anderen den Griff zum Kapo | sonst passt es nicht zusammen |
| 222 | „Songs mit KI digitalisieren“ steht nur in den Einstellungen, kein Hinweis beim Import und kein Entwicklermodus | von Thomas so gewünscht; Musiker sollen es nicht sehen müssen |
| 223 | Die Anweisung an die KI ist für alle Sprachen derselbe englische Text, das Beispiel ist eine Tonleiter mit „la“ | die Formate sind englisch beschrieben; Vertrag A2 erlaubt kein Lied |
| 224 | Die App sendet nichts an eine KI. Sie prüft nur die eingefügte Antwort und nennt Stimme und Takt, wo etwas nicht aufgeht | kein Schlüssel, keine Kosten; ob jeder Ton stimmt, muss ein Mensch vergleichen |
| 225 | ABC wird als Notenformat gelesen (Datei, Zwischenablage, `.txt`) | kurz genug für einen Chat, kann mehrere Stimmen mit Text |
| 226 | „Ausgeschrieben“ ist eine Ansicht je Song, dazu eine Vorliebe für alle Songs; anfangs aus | von Thomas: Die meisten lesen Strophen untereinander, gebraucht wird es bei Liedern, in denen man unsicher ist |
| 227 | Ausgeschriebene Noten entstehen nur für die Ansicht, in derselben Reihenfolge wie der Text. Taktzahlen bleiben die des Originals, eigene Striche liegen in jeder Strophe | nichts wird doppelt gespeichert; „ab Takt 12“ meint für alle dasselbe |
| 228 | „Zu einer Setliste hinzufügen“ zeigt eigene Setlisten und die aller Gruppen, die eine Ausgabe des Songs haben; die Gruppe bekommt ihre Ausgabe | von Thomas; Gruppen ohne den Song bleiben weg |
| 229 | Hat eine Zentrale mehrere Organisationen, steht jede in allen Gruppenauswahlen unter eigener Überschrift | von Thomas; bei einer Organisation bleibt es wie vorher |
| 230 | Der Papierkorb für Eigenes gilt für Songs, Setlisten und deren Dateien, erreichbar über die Einstellungen; endgültig gelöscht nach 30 Tagen, am Gerät einstellbar. Was vor dem Update gelöscht wurde, zählt ab dem Update | von Thomas gewählt, ohne Termine, Proben und Umfragen; niemand soll durch ein Update etwas verlieren |
| 231 | Gruppen auf einer Zentrale behalten ihre festen 30 Tage und ihren eigenen Papierkorb, die Einstellungen führen dorthin | das räumt die Zentrale auf, nicht das Gerät |
| 232 | Akkordmuster gehören zum Song, mit Vorschlägen aus dem Text und aus anderen Songs, und stehen im ChordPro-Text | von Thomas gewählt; so gehen sie bei Tonart, Gruppe und Sicherung mit |
| 233 | Stimmen zusammenführen ergibt eine neue Stimme, die Originale bleiben; gleiche Noten stehen einmal | von Thomas gewählt; nichts geht verloren |
| 234 | Die Setlistenauswahl sagt nur, dass der Song schon enthalten ist, und lässt ihn trotzdem hinzufügen | von Thomas; manche Lieder kommen mehrfach vor |
| 235 | Sounddateien als M4A über das System (iOS, macOS, Android), sonst WAV; der Name der Stimme steht im Dateinamen, mehrere Dateien werden im Browser ein ZIP | von Thomas gewählt; klein genug zum Verschicken, kein neues Paket |
| 236 | Alle Exporte stehen auf einem eigenen Blatt | das Menü war auf kleinen Handys zu lang |
| 237 | Die Setliste neben der Bühne gibt es mit Titeln, nur mit Nummern oder ausgeblendet; die Knöpfe stehen in der Liste, die Wahl bleibt auf dem Gerät | von Thomas gewählt; das Symbol in der oberen Leiste allein war nicht zu finden |
