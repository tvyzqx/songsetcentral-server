# Prüfliste

Ein Rundgang für alles, was seit 0.1.4 offen ist, nach Situationen sortiert. Hier steht nur, was Tests nicht zeigen können oder was
Geschmackssache ist. Punkte aus 0.1.4 sind übernommen und zusammengelegt.

**Vorbereitung**
- TestFlight-Build auf iPhone und iPad, ein Computer mit https://ssc.t-velope.cc.
- Den Ordner [`docs/pruefung`](pruefung) in „Dateien“ auf dem iPhone. Alles darin ist gemeinfrei oder selbst erzeugt.
- Bei Fehlern bitte Nummer, Bildschirmfoto und Uhrzeit notieren.

## Ergebnisse aus Build 7 (2026-12-27)

F1 Kapo, F2 Tonart, F3 Songliste und F4 Fassung je Song in der Setliste: alle vier in Ordnung. Der Rundgang unten ist noch offen.
Dazu kamen neun Wünsche. Sie sind gebaut und in TestFlight-Build 9. Am iPhone bitte ansehen:

| Nr. | Neu | Bitte ansehen | Ergebnis |
|---|---|---|---|
| G1 | Neues Symbol, darunter und auf Home „Songvelope“ | Homescreen hell, dunkel und getönt, Startbild | |
| G2 | Tonart und Kapo als Zeichen mit Wert (♯♭ und Kapodaster) | Ist auf einen Blick klar, was gemeint ist? | |
| G3 | Kein Fenster „Als Nächstes“ mehr; Ansagen stehen als Zeile über dem Song | Setliste mit Ansage abspielen | |
| G4 | Rollen, während der Text läuft | Läuft er nach dem Loslassen von dort weiter? | |
| G5 | Zwei Finger vergrößern Text, Noten und PDF | Fühlt es sich flüssig an, vor allem in den Noten? Wird beim Loslassen versehentlich geblättert? | |
| G6 | Wisch nach links oder rechts wechselt den Song der Setliste | Auch auf Noten und PDF; stört es den Wisch vom Rand zurück? | |
| G7 | Einstellungen → „Bühne“: Größe und Weiß auf Schwarz oder Schwarz auf Weiß | Passt 100 % als übliche Größe für Noten und Text zugleich? | |
| G8 | Bildschirm bleibt auch nach dem Songwechsel an (vorher ein Fehler) | Zweiten Song einer Setliste länger als die Bildschirmsperre offen lassen | |
| G9 | Stimmgerät und Intonation hören leise Töne besser | Leise singen oder Gitarre ohne Verstärker, bei etwas Lärm | |

Rückmeldung von Thomas am 2026-12-27 zu G und H: „soweit ich das einschätzen kann okay“.

## H. Mitsingen und Stimmumfang (ab TestFlight-Build 9)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| H1 | Song mit Noten öffnen → „Noten“ → Mikrofon → „Los“ | Einzähler, Notenband und Klick laufen genau zusammen; der Punkt folgt deiner Stimme ohne Zittern | |
| H2 | Zweimal hintereinander sauber singen | Das Ergebnis passt zu deinem Gefühl; beim zweiten Mal reagiert die Anzeige eher besser | |
| H3 | Einstellungen zum Mitsingen → „Ton für Ton“, dabei „Ton anhören“ | Geht weiter, sobald du den Ton hältst; der gespielte Ton zählt nicht als gesungen | |
| H4 | Mit Kopfhörern (Kabel und Bluetooth) „Stimme mitspielen“ einschalten | Klang bleibt gut, das Mikrofon hört weiter dich | |
| H5 | Üben → „Stimmumfang“ einsingen | Tiefster und höchster Ton stimmen (am Klavier prüfen), ein Knarren zählt nicht mit | |
| H6 | Danach einen zu hohen Song öffnen, nur deine Stimme zeigen | Hinweis „… zu hoch für dich“, „Umstellen“ verschiebt sinnvoll | |

## I. Gruppen und gleiche Songs (ab dem nächsten Build)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| I1 | Setliste „Nur für mich“ → Menü → „Einer Gruppe geben“, einmal verschieben, einmal kopieren | Beim anderen kommt sie mit Tonart, Kapo und Ansagen an | |
| I2 | Song weitergeben, den die Gruppe schon hat | Eine verständliche Frage; „Vorhandenen nehmen“ gibt nichts doppelt | |
| I3 | Mit einem Testkonto: Song vormerken, Gruppe verlassen, einen weiteren ankreuzen | Beide bleiben mit Noten und Dateien, der Rest ist weg | |

## J. Anmeldung, private Bibliothek und Ausgaben (ab 0.1.10)

**Von Thomas am 2026-12-28 als angenommen behandelt, aber nicht geprüft.** Die Punkte bleiben stehen: Fällt dabei etwas auf, vor allem bei der Anmeldung (J1), bitte melden.

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| J1 | Auf dem Gerät, auf dem die Anmeldung zuletzt still abbrach, erneut anmelden, per Link und per Adresse | Es klappt, **oder** es steht eine Kennung da. Die Kennung bitte notieren | |
| J2 | https://ssc.t-velope.cc/operator → „Private Bibliotheken“ → „Jede Person mit Konto“; dann auf dem iPhone Einstellungen → „Private Bibliothek“ → „Einschalten“ | Songs, Noten und Setlisten erscheinen auf dem iPad, nachdem du dort angemeldet bist | |
| J3 | Auf dem iPad mit eigenen Songs dasselbe einschalten | Gleiche Songs nennt die App einmal gesammelt; danach ist nichts doppelt und nichts weg | |
| J4 | Einen eigenen Song einer Gruppe geben, ihn danach bei dir ändern | In der Liste ein Eintrag mit „Meine“ und dem Namen der Gruppe; die Änderung kommt bei der Gruppe an | |
| J5 | Jemand anderes ändert den Song der Gruppe | Am Song steht „… hat etwas geändert“; erst „Übernehmen“ ändert deinen | |
| J6 | Gruppe → Verwaltung → Einstellungen: „Eigene Kopien erlauben“ und Hinweis umstellen | Sind die beiden Schalter verständlich? | |
| J7 | Einen eigenen Song einer Gruppe geben (ab Build 11) | Er bleibt unter „Meine“ und steht in „Alles“ einmal, mit beiden Marken | |
| J8 | In der Songliste „Mehrere auswählen“ → Songs der Gruppe → „In meine Bibliothek kopieren“ | Deine früher weggegebenen Songs sind wieder auch deine, nichts steht doppelt | |

## K. Mitsingen für Gäste (ab 0.1.12)

Vorher unter https://ssc.t-velope.cc/operator → „Mitsingen für Gäste“ einschalten. Zweites Handy ohne App und ohne WLAN der Zentrale.

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| K1 | iPhone: Setliste → Menü → „Mitsingen für Gäste“ → „Freigeben“, mit dem zweiten Handy den QR-Code scannen | „Gleich geht es los“; der Hinweis zu Liedtexten ist verständlich und nervt nicht | |
| K2 | „Setliste abspielen“, blättern, im Text rollen | Das zweite Handy folgt sofort; der Text ist aus einem Meter gut lesbar | |
| K3 | Am zweiten Handy selbst blättern, dann „Zum aktuellen Lied“; einmal Flugmodus an und wieder aus | Blättern geht auch ohne Netz, danach ist es von selbst wieder dabei | |
| K4 | Zweites Handy zwei Minuten liegen lassen | Der Bildschirm bleibt an | |
| K5 | Während der Freigabe die App auf dem iPhone kurz verlassen und zurückkommen | Es steuert weiter | |
| K6 | „Beenden“ | Das zweite Handy zeigt sofort „Das Mitsingen ist beendet“ | |

## M. Noten, Stimmen, Schreibweise (ab 0.1.15)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| M1 | Üben → Übungen → eine Übung antippen; dann drei Songs mit Noten nacheinander öffnen | Das Beispiel ist zu sehen. Beim ersten Song kurz „Noten werden gezeichnet …“, danach deutlich schneller | 2026-12-30: klappt |
| M2 | Noten offen lassen, App 10 Minuten in den Hintergrund, Gerät sperren, wieder öffnen, dann einen anderen Song | Die Noten sind da oder kommen von selbst wieder. Steht „Nochmal versuchen“ da: bitte die Kennung aufschreiben | 2026-12-30: klappt |
| M3 | Einen Chorsatz abspielen, dann Einstellungen → „Musikansicht“ → „Klang für Gesang“ ändern | Erst Klavier, danach der gewählte Klang, auch in der Übespur | 2026-12-30: klappt |
| M4 | Noten → „Ansicht“ → zweimal „Oktave tiefer“, danach eine andere Tonart wählen | Die Noten stehen im Bassschlüssel; die Tonart ändert sich, die Oktave bleibt | 2026-12-30: klappt |
| M5 | Reiter „Stimmen“ bei einem Song mit Noten und einer Aufnahme: ⋮ → „Dateien zuordnen“ | Die Aufnahme steht unter der Stimme und lässt sich dort abspielen. Alte Stimmen mit Dateien sind noch da, Unklares unter „Ohne Noten“ | 2026-12-30: klappt |
| M6 | Einstellungen → „Musikansicht“ → „Meine Stimme“ eintragen, einen Gruppensong öffnen und üben | Nur deine Zeile ist offen, „Alle Stimmen“ ist einen Tipp entfernt | 2026-12-30: klappt |
| M7 | „Deutsch: H, B“ wählen, dann Song, Bühne, PDF und Bearbeiten ansehen | Überall H und B; beim Bearbeiten B und Bb mit einem Hinweis | 2026-12-30: klappt |

## N. Üben, Verstehen, Stimmgerät, Verwaltung (ab 0.1.15)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| N1 | Üben → Übungen → „Fünfton-Tonleiter“: Pause „Kurz“, „Übung starten“ | Nach jeder Wiederholung steht „Atmen“ da, kurz davor erklingt der neue Anfangston; die Pause reicht zum Atmen | 2026-12-30: klappt |
| N2 | Vor der Übung „Noten mitspielen“ einschalten, Lautstärke ändern, mit Kopfhörern üben | Die Noten klingen mit, die Lautstärke passt; beim nächsten Mal ist es noch so eingestellt | 2026-12-30: klappt |
| N3 | Stimmgerät: Gitarre oder ein anderes Instrument stimmen, einmal mit Zeiger, einmal mit Streifen (Knopf oben rechts) | Die Saite wird erkannt, der Zeiger ist ruhig, ein Haken erscheint; passt zu einem anderen Stimmgerät | 2026-12-30: noch nicht geprüft |
| N4 | Im Stimmgerät eine Saite antippen | Der Ton klingt sauber, danach hört das Gerät wieder zu | 2026-12-30: noch nicht geprüft |
| N5 | Üben → „Verstehen“: ein Problem antippen, eine Karte lesen und ausprobieren | Verständlich, hilft sofort, Beispiel klingt richtig. Fehlt ein Thema oder stimmt etwas nicht? | 2026-12-30: klappt |
| N6 | Gruppe öffnen → Songs → „In meine Bibliothek kopieren“ | Auswahl, danach „Schon in deiner Bibliothek“; unter Songs steht jeder nur einmal | 2026-12-30: klappt |
| N7 | Gruppen → Name der Organisation: alle fünf Reiter ansehen, eine Testgruppe anlegen und wieder löschen | Alles zu finden, die Gruppe steht danach unter „Gelöschte Gruppen“ | 2026-12-30: noch nicht geprüft |
| N8 | Am Computer `/operator`: Testorganisation anlegen, öffnen, umbenennen, schließen, endgültig löschen; „Regeln“ ansehen | Übersichtlich, nichts Unerwartetes bei deiner echten Organisation | 2026-12-30: noch nicht geprüft |

## O. Noten, Mitsingen, Bibliothek (ab 0.1.16)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| O1 | Songs öffnen, oben auf den Titel tippen und eine Gruppe wählen | Die eigene Zeile für die Auswahl ist weg, die Marken am Song sind klein und gelb | 2026-12-30: klappt |
| O2 | Song mit Noten → „Noten“, mitten in die Noten tippen, dann „Ab Takt …“ | Der Takt ist markiert, dort beginnt es | 2026-12-30: klappt |
| O3 | Während es spielt, weiter vorn und weiter hinten in die Noten tippen; auch mit „Schleife“ | Springt sofort dorthin, ohne Knacken und ohne Pause | 2026-12-30: klappt |
| O4 | Oben auf die Tonart tippen, zwei Schritte höher, „Als Fassung speichern“ | „Jetzt A statt G (+2)“, danach ist die Fassung gewählt; Zurücksetzen geht auch | 2026-12-30: klappt; Wünsche dazu in 0.1.17 |
| O5 | Alle Knöpfe oben und unten einmal benutzen | Du findest alles ohne Suchen. Fehlt etwas oder heißt etwas unklar? | 2026-12-30: klappt; untere Leiste wird vom iPhone abgeschnitten (0.1.17) |
| O6 | „Mitsingen“ ohne Kopfhörer, dann mit | Schlüssel und Vorzeichen bleiben stehen, die Noten ziehen darauf zu und verblassen; die Größe passt auch im Querformat | 2026-12-30: klappt; Noten ruckeln, Lücken in der Stimme, Schrift zu klein (0.1.17) |
| O7 | Beim Mitsingen schnelle Töne singen, auch „Ton für Ton“ | Der Punkt folgt schneller als in Build 15 und springt nicht in falsche Oktaven | 2026-12-30: klappt |
| O8 | Üben → „Fünfton-Tonleiter“ | Gleiche Anzeige wie beim Mitsingen, „Atmen“ steht dazwischen | 2026-12-30: klappt |

## P. Mitsingen, Tonart, Kopfhörer (ab 0.1.17)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| P1 | Mitsingen, eine Strophe singen, dabei auch falsche Töne und deutliche Konsonanten | Dein Punkt und deine Linie liegen über den Noten und reißen nicht ab, auch wenn der Ton falsch ist | |
| P2 | Dabei auf die Bewegung achten, hoch und quer | Die Noten laufen gleichmäßig, nichts springt in der Höhe | |
| P3 | Beim Mitsingen oben rechts die Einstellungen: Schriftgröße ändern | Text ist größer als vorher und lässt sich einstellen, nichts überlappt | |
| P4 | Einstellungen → „Musikansicht“ → „Ton und Bild abgleichen“: Probe abspielen, mittippen, danach mitsingen; auch mit deinen üblichen Kopfhörern | Ton und Linie treffen sich. Welcher Wert kam heraus? | |
| P5 | Noten beim Mitsingen zur Seite ziehen: vor dem Start, mitten im Lied und bei „Ton für Ton“ | Du kommst an jede Stelle; nach dem Loslassen geht es sofort weiter | |
| P6 | Song mit Noten öffnen, hoch und quer | Die untere Leiste ist ganz zu sehen und gut zu treffen | |
| P7 | Oben auf die Tonart tippen: zwei Halbtöne höher, als Fassung speichern, zurück zum Original; dasselbe unter „ChordPro“ | Nur eine Tonart heißt „Original“, die Halbtöne zählen von dort, „Oktave“ bricht nicht um | |
| P8 | Im selben Blatt „Meine Stimme“ (nur bei Songs mit mehreren Stimmen) und „Für Blasinstrumente“ ansehen | Du findest beides und verstehst, wofür es ist | |
| P9 | Kopfhörer mit **Kabel** anschließen (auch über Adapter), Mitsingen → Kopfhörer-Zeichen oben → „Eigene Stimme im Kopfhörer“, „Verstärkung“ verstellen; dann den Stecker ziehen | Du hörst dich ohne störende Verzögerung, lauter und leiser; ohne Stecker ist sofort Ruhe. Die Tonerkennung geht weiter | |
| P10 | Dasselbe mit Bluetooth-Kopfhörern | Die Funktion ist gesperrt, der Hinweis erklärt warum | |

## Q. Rechtliches (ab 0.1.17)

Q5 bis Q11 brauchen auch die neue Version der Zentrale.

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| Q1 | Bibliothek → **+** | Einmal erscheint „Lieder haben Rechte“, danach nie wieder; Beispielsongs gibt es nicht mehr | |
| Q2 | Einstellungen → „Über die App“ | „Angaben zur App“ öffnet deine Seiten auf t-velope.cc; darunter getrennt die Angaben des Betreibers | |
| Q3 | ~~App ohne Zentrale: kein „Gruppen“~~ | **Überholt seit 2027-01-01:** „Gruppen“ gibt es jetzt immer, siehe U1 | entfällt |
| Q4 | Mitsingen → „Eigene Stimme im Kopfhörer“ mit Kabel einschalten | Vor dem ersten Mal kommt die Warnung, Verstärkung beginnt bei 0 und geht bis +12 dB | |
| Q5 | `/operator` → „Rechtliches“: Vorlagen einsetzen, ausfüllen, veröffentlichen | Verständlich, was wohin gehört? Passt die Vorlage für deine Band? | |
| Q6 | Danach in der App „Gruppen“ öffnen | Die App bittet, die Nutzungsbedingungen zu lesen; oben steht deutlich, dass sie vom Betreiber sind | |
| Q7 | Song einer Gruppe → Menü → „Inhalt melden“, dann `/operator` → „Meldungen“ → sperren, wieder freigeben | Song verschwindet bei allen und kommt zurück | |
| Q8 | Setliste → „Gemeinsam singen“ → „Freigeben“ | Vor jeder Freigabe fragt die App, ob du die Lieder zeigen darfst | |
| Q9 | `/operator` → „Betrieb“ → „E-Mail“: Postfach eintragen, „Testmail senden und speichern“ (steht es schon in der Konfiguration, zeigt die Seite es nur an) | Testmail kommt an; das Passwort ist danach nirgends zu sehen | |
| Q10 | Mit einer zweiten E-Mail-Adresse über eine Einladung ein neues Konto anlegen | Die App sagt „Sieh in dein Postfach“; hinter dem Link stehen deine Nutzungsbedingungen mit Haken; danach klappt die Anmeldung und die Gruppe ist da | |
| Q11 | `/operator` → „Rechtliches“ → „Zustimmungen“ | Das neue Konto steht dort mit Fassung, Zeit und „über den Link in der E-Mail“; der Wortlaut lässt sich öffnen | |

## R. PDF und Bilder als Notenansicht (ab 0.1.17, TestFlight-Build 17)

Zuerst R1 bis R5, sie hängen am Gerät und ließen sich hier gar nicht prüfen. Der Scanner (Swift) ist in Build 17 zum ersten Mal enthalten.

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| R1 | iPhone: Song hinzufügen → „Notenblätter fotografieren“ → scannen, drei Seiten | Der Scanner des iPhones öffnet sich, danach ist es ein Song mit drei geraden Seiten | |
| R2 | Mehrere Fotos aus der Mediathek (auch HEIC) wählen, schräg und mit Schatten | Die App fragt einmal „ein Stück oder einzelne Songs“; Ecken lassen sich ziehen, Schatten sind weg. Wie lange dauert eine Seite? | |
| R3 | Ein Bild und ein PDF aus „Dateien“ mit „Öffnen mit“ an die App geben | Beide werden Songs und öffnen direkt die Bühne | |
| R4 | Viele PDFs auf einmal importieren (gern 200), dabei die App kurz verlassen | Läuft durch, die App bleibt bedienbar; danach eine Frage nach dem Interpreten, nicht 200 | |
| R5 | Sehr großen Scan (über 50 MB) auf der Bühne durchblättern | Kein leeres Blatt beim Blättern, das Gerät wird nicht heiß | |
| R6 | Bühne auf iPhone und iPad, hoch und quer: „Zwei Seiten“, halbe Seiten, Seitenregler | Im Querformat ist jede Seite groß genug; die Bedienung stört beim Lesen nicht | |
| R7 | iPad: „Anmerken“ auf der Bühne, mit dem Pencil zeichnen, mit zwei Fingern zoomen, Pedal treten | Nur der Pencil zeichnet, der Finger verschiebt; das Pedal blättert weiter | |
| R8 | Stempel und Text setzen und verschieben, Strichbreite wechseln | Groß genug zum Lesen aus Spielabstand? Fehlt ein Zeichen, das du oft brauchst? | |
| R9 | Seiten einrichten → „Sprung hinzufügen“, danach auf der Bühne auf den Punkt tippen | Der Punkt ist leicht zu treffen, der Ring zeigt die Zielstelle lange genug | |
| R10 | Ein Liederbuch importieren → „in einzelne Songs teilen“ | Titel und Seiten stimmen; das Buch bleibt als Song erhalten | |
| R11 | Lesezeichen, Ränder und Sprung am iPad einstellen, dann iPhone öffnen (gleiche Zentrale) | Auf dem iPhone sieht es genauso aus; andere in der Gruppe sehen nichts davon | |
| R12 | Falls du forScore hast: PDFs, CSV-Export (Backups) und eine Setliste (4SS) zusammen importieren | Übersicht stimmt; nach „Übernehmen“ sind Titel, Komponist, Schlagwörter und Setliste da | |
| R13 | Zu zweit: gemeinsam blättern in einem PDF | Beide sind auf derselben Seite, auch mit anderer Reihenfolge der Seiten | |

## S. Import, Kapo, Tabulatur, Symbol (ab 0.1.17, TestFlight-Build 17)

Zuerst S1 bis S3 mit einem echten Song von deiner Gitarrenseite. Hier wurde nur mit selbst geschriebenen Blättern im gleichen Aufbau geprüft.

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| S1 | Ein Akkordblatt mit Kapo 3 im Browser kopieren → Songs → Plus → „Aus der Zwischenablage“ | Titel, Interpret, Tonart und Kapo sind da; angezeigt werden die gleichen Akkorde wie auf der Seite | |
| S2 | Dasselbe Blatt als PDF laden und importieren (auch über „Teilen“) | Wie S1, das PDF ist als Reiter dabei. Stehen die Akkorde über der richtigen Silbe? | |
| S3 | Dein Lied in Bb von neulich öffnen → „Kapo“ → Bund 3 → „Das sind schon Griffe“ | Griffe wie im Original, Tonart Bb, „Bund 3 … (Original)“; „Rückgängig“ holt den alten Text zurück | |
| S4 | Song bearbeiten → Feld „Kapo (Original)“ unter der Tonart | Umstellen und Speichern zeigt die passenden Griffe, der Text muss nicht von Hand geändert werden | |
| S5 | Eine Datei ohne Interpret importieren, danach fünf auf einmal | Einmal fragt ein Dialog, bei fünf steht eine Zeile „… fehlt der Interpret“ | |
| S6 | Song mit Tabulatur im Text auf dem iPhone, hoch und quer, auch auf der Bühne | Saiten genau untereinander, lange Zeilen brechen am Taktstrich um | |
| S7 | Noten → „Ansicht“ → „Tabulatur unter den Noten“, Gitarre | Unter jeder Zeile die Bünde, bei Akkorden auch der Griff. Lassen sich die Bünde gut spielen? | |
| S8 | S7 mit Bass und Ukulele, nur „Griffe“, mit Kapo, auf der Bühne und gedruckt | Überall gleich; auf dem iPhone noch lesbar? Sind Noten und Tab der Griffe zu viel auf einmal? | |
| S9 | Symbol auf dem Startbildschirm, beim Start, auf Home und in den Einstellungen, hell und dunkel | Immer auf Creme, nichts abgeschnitten | |
| S10 | Einen Song mit Kapo einer Gruppe geben und auf einem Gerät mit älterer App öffnen | Dort klingende Akkorde ohne Kapo, sonst nichts Auffälliges | |

## T. Spanisch, Französisch, Italienisch (ab 0.1.17, TestFlight-Build 17)

Am besten mit jemandem, der die Sprache spricht: Übersetzt hat eine KI, kein Muttersprachler hat es gelesen.

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| T1 | iPhone auf Spanisch, Französisch oder Italienisch stellen, App öffnen | Alles in dieser Sprache. Unter Einstellungen → „Darstellung“ lässt sich die Sprache auch nur für die App wählen | |
| T2 | In dieser Sprache Mikrofon, Kamera und Erinnerungen zum ersten Mal benutzen | Auch die Fragen von iOS stehen in der Sprache | |
| T3 | Einstellungen → „Musik“ → Tonnamen „Do Re Mi“, dann Song, Bühne, Griffe, Stimmgerät ansehen | Überall Do Re Mi, lange Akkorde wie „Sol#m7/Re#“ überdecken sich nicht | |
| T4 | Ein Akkordblatt in der Sprache aus dem Netz einfügen (Estribillo, Couplet, Ritornello, Cejilla, Capo) | Abschnitte, Tonart und Kapo sind erkannt, Akkorde in Do Re Mi auch | |
| T5 | Größte Schrift in iOS einstellen, Home, Song, Bühne und Setliste ansehen | Nichts abgeschnitten; französische Texte sind die längsten | |
| T6 | „Passwort vergessen“ aus der App in dieser Sprache | Die Mail kommt in derselben Sprache | |
| T7 | Jemand, der die Sprache spricht, liest Home, einen Song, „Verstehen“ und eine Einladung | Klingt natürlich? Falsche Fachwörter bitte notieren, das Glossar steht in `docs/SPRACHEN.md` der App | |

## U. Gruppen auf diesem Gerät (ab 0.1.18, TestFlight-Build 18)

Ohne Zentrale prüfen, am besten auf einem Testgerät oder vor dem Verbinden. U6 bis U9 brauchen eine oder zwei Zentralen.

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| U1 | App ohne Zentrale öffnen, unten auf „Gruppen“ | Der Bereich ist da. „Auf diesem Gerät“ mit Handysymbol, darunter „Planung“ mit deinen Terminen, Proben und Umfragen | |
| U2 | „Gruppe anlegen“ für zwei Bands, einen Song in beide aufnehmen (Song lange drücken → „Gruppen auf diesem Gerät“) | In der Bibliothek steht der Song nur einmal. Findest du den Weg ohne Hilfe? | |
| U3 | Bibliothek → oben auf „Bibliothek“ → eine Band wählen | Nur ihre Songs; oben steht der Name und klein „Auf diesem Gerät“ | |
| U4 | Dabei **+** und einen Song importieren | Ein Haken sagt, dass neue Songs in die Band kommen; abgewählt bleibt der Song draußen | |
| U5 | Eine Setliste mit Songs in die Band aufnehmen, dann einen Termin oder eine Probe | Die App bietet an, die fehlenden Songs auch aufzunehmen. Dauert die Meldung lang genug zum Antippen? | |
| U6 | Zentrale verbinden, „Gruppen“ und alle Auswahlen ansehen (neue Setliste, neuer Termin, „Einer Gruppe geben“) | Deine lokalen Gruppen bleiben. Überall steht dabei, ob eine Gruppe auf dem Gerät oder auf welcher Zentrale sie ist | |
| U7 | Lokale Gruppe → „Verwaltung“ → „Auf eine Zentrale übertragen“ | Die App fragt nach der Gruppe und ob du das teilen darfst. Danach sind Songs und Setlisten dort **und** hier; Termine nur hier | |
| U8 | Dasselbe noch einmal | Nichts ist doppelt; die Setliste ist mit „Gibt es dort schon“ abgewählt | |
| U9 | Private Bibliothek ein- und wieder ausschalten | Die Songs bleiben in ihren lokalen Gruppen. Auf dem zweiten Gerät gibt es die Gruppen nicht, das steht auch unter „Verwaltung“ | |
| U10 | Eine lokale Gruppe löschen | Songs, Setlisten und Termine sind alle noch da, die Bibliothek zeigt wieder alles | |
| U11 | „Alles sichern“, App löschen und neu installieren, wiederherstellen | Die lokalen Gruppen sind mit Inhalt wieder da | |
| U12 | Größte Schrift in iOS, lange Gruppennamen | Nichts abgeschnitten, was man zum Bedienen braucht | |

## Y. Bühne auf dem iPad (nach 0.1.18, ab TestFlight-Build 20)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| Y1 | iPad quer, Setliste abspielen, oben in der Liste auf den Doppelpfeil | Nur noch die Nummern; Antippen wechselt den Song. Sind sie groß genug? | |
| Y2 | Daneben auf „Setliste ausblenden“, dann oben neben dem X auf das Symbol mit der Spalte | Der Song hat die ganze Breite und bleibt an seiner Stelle; die Liste kommt zurück, wie sie war | |
| Y3 | Bühne schließen, App neu starten, andere Setliste abspielen | Die Wahl ist geblieben | |
| Y4 | „Schwarz auf Weiß“, Song mit Text und Akkorden, mit einer und mit mehreren Spalten | Der Liedtext ist schwarz, die Akkorde sind rot | |

## X. Papierkorb, Akkordmuster, Stimmen, Sounddateien (nach 0.1.18, ab TestFlight-Build 19)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| X1 | Song mit Noten → Menü → „Exportieren“ → „Als Sounddatei“ → „Alle Stimmen“, „Je Stimme eine Datei“ → teilen, in „Dateien“ sichern | Je Stimme eine Datei mit der Endung .m4a und der Stimme im Namen. Steht dort .wav, bitte melden | |
| X2 | Eine der Dateien in einem anderen Player abspielen, auch auf einem anderen Handy | Sie klingt richtig und ist von Anfang bis Ende da | |
| X3 | Eine Stimme wählen, „Die anderen Stimmen leise dazu“, Tempo 80 % | Deine Stimme ist gut zu hören, die anderen dahinter. Passt das Verhältnis? | |
| X4 | Song in eine andere Tonart legen, dann Sounddatei | Sie klingt in der gezeigten Tonart | |
| X5 | Song → Reiter „Stimmen“ → Menü bei Sopran → „Mit einer Stimme zusammenführen“ → Alt → „Nur diese zeigen“ | Beide in einem Notensystem, gleiche Noten einmal. Ist es bei deinen Liedern lesbar? | |
| X6 | Song → Menü → „Akkordmuster“, einen Vorschlag antippen, speichern, Tonart ändern | Die Zeile steht über Text und Noten und geht mit | |
| X7 | Bei einem zweiten Song „Aus einem anderen Song“ | Das Muster kommt in der Tonart dieses Songs | |
| X8 | Bühne: Akkordmuster ein- und ausblenden | Gut lesbar, nimmt nicht zu viel Platz? | |
| X9 | Song löschen, Setliste löschen → Einstellungen → „Papierkorb“ → wiederherstellen | Beides ist vollständig wieder da, auch mit Dateien und Reihenfolge | |
| X10 | Song zu einer Setliste hinzufügen, in der er schon ist | Der Hinweis steht da, hinzufügen geht trotzdem | |

## W. Ausgeschriebene Noten, Setlisten, Organisationen (nach 0.1.18, ab TestFlight-Build 19)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| W1 | Lied mit mehreren Strophen unter den Noten: Bühne → Menü oben rechts → „Ausgeschrieben“ | Jede Strophe hat eigene Noten und eine Textzeile, der Refrain steht nach jeder Strophe. Stimmt die Reihenfolge? | |
| W2 | Dort singen und blättern | Du findest nach jeder Zeile sofort weiter. Ist die Größe gut? | |
| W3 | Song schließen, wieder öffnen; einen anderen Song öffnen | Der erste bleibt ausgeschrieben, der andere nicht | |
| W4 | Lied mit Klammern 1. und 2. oder D.C./D.S. ausschreiben | Nichts fehlt und nichts ist doppelt. Bei welchem Lied nicht? | |
| W5 | „Noten“ → Ansicht → „Ausgeschrieben“, abspielen, in Strophe 2 tippen | Der goldene Takt läuft mit und springt in Strophe 2 | |
| W6 | Ausgeschrieben einen Strich zeichnen, dann „Ausgeschrieben“ ausschalten | Der Strich liegt in jeder Strophe, danach einmal an seinem Takt | |
| W7 | Einstellungen → Musikansicht → „Noten immer ausschreiben“ | Gilt für alle Lieder mit Strophen oder Wiederholungen | |
| W8 | Song mit Reitern öffnen → Menü → „Zu einer Setliste hinzufügen“ | Deine Setlisten und die aller Gruppen, die den Song haben, mit Gruppe und Ort | |
| W9 | Dort eine Setliste einer Gruppe wählen und sie öffnen | Der Song ist drin, mit der Ausgabe dieser Gruppe | |
| W10 | Bibliothek → Titel antippen | Jede deiner zwei Organisationen hat eine eigene Überschrift mit ihren Gruppen | |

## V. Griffe zu Akkorden und Songs mit KI (ab 0.1.18, TestFlight-Build 18)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| V1 | Song mit Akkorden öffnen, auf einen Akkord tippen, dann wischen | Der Griff erscheint sofort, Wischen zeigt andere Griffe. Trifft man auch kleine Akkorde? | |
| V2 | Im Griff oben rechts dein Instrument wählen, App neu starten | Die Wahl bleibt, auch in den Einstellungen unter „Musik“ | |
| V3 | Noten → „Kombiniert“, auf einen Akkord tippen | Derselbe Griff. Noten antippen geht wie vorher | |
| V4 | Bühne mit Text und mit Noten: Akkord lange drücken, danach kurz tippen | Langes Drücken zeigt den Griff und markiert keinen Text; kurzes Tippen blättert wie immer, auch direkt danach | |
| V5 | Song mit Kapo, Griff für Gitarre und dann für Klavier oder Bass | Gitarre zeigt den Griff zum Kapo, Klavier und Bass den klingenden Akkord | |
| V6 | Üben → „Akkorde“: einige Akkorde wählen, die du kennst (F, Bm7, D/F#) | Der erste Griff ist der, den du auch nimmst. Welcher nicht? | |
| V7 | Dort „Griff → Akkord“: einen Griff antippen | Der richtige Name, „Anhören“ klingt passend | |
| V8 | Jemand mit Bass, Ukulele, Geige oder Akkordeon sieht sich seine Griffe an | Spielbar und so dargestellt, wie es üblich ist? | |
| V9 | Einstellungen → „Songs mit KI digitalisieren“ → „Noten mit Stimmen“: Anweisung kopieren, mit einem mehrstimmigen Blatt in deine KI geben, Antwort einfügen | Die Seite nennt Takte und Stimmen; stimmt etwas nicht, lässt sich die Korrektur für die KI kopieren | |
| V10 | Den Song aus V9 importieren und mit dem Blatt vergleichen | Stimmen, Text, Akkorde und Wiederholungen sind da. Wie viele Töne sind falsch? | |
| V11 | V9 mit „Text mit Akkorden“ und mit „Große Partitur“ | Beides lässt sich importieren, die Partitur auch als Datei | |
| V12 | Eine `.abc`-Datei in „Dateien“ antippen | Songvelope steht zur Wahl und importiert sie | |

## L. Rückmeldungen nach dem Party-Modus (ab 0.1.14)

Teil K gilt als geprüft: Thomas am 2026-12-29: „Partymodus klappt sehr gut.“

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| L1 | App neu starten, unter Songs einen Song lange drücken → „Zu einer Setliste hinzufügen“ | Auswahl erscheint sofort, auch „Neue Setliste“ | 2026-12-29: klappt |
| L2 | Song mit Akkorden ohne Text öffnen (Intro, Zwischenspiel) | Klar zu sehen, was zusammengehört und was getrennt ist | 2026-12-29: klappt |
| L3 | iPad: Bühne quer und hoch, kurzer und langer Song; Menü → „Spalten für den Text“ | Ganzer Text ohne Scrollen, Schrift groß genug; langer Song blättert um ganze Seiten | 2026-12-29: klappt |
| L4 | In „Dateien“ und in Mail eine MusicXML-, ChordPro- und PDF-Datei: Teilen oder „Öffnen mit“ → Songvelope, einmal bei geschlossener App | Der Song wird importiert und öffnet sich; dieselbe Datei nochmals fragt nach | 2026-12-29: klappt |
| L5 | Üben → Übungen: eine Übung antippen, Beispiel anhören, „Übung starten“ | Passt ganz auf den Bildschirm; der Punkt folgt der Stimme; tiefe Noten im Bassschlüssel | 2026-12-29: klappt sehr gut, nur das Beispiel blieb weiß; behoben in 0.1.15, siehe M1 |
| L6 | Beispiel und ein Lied abspielen, über Lautsprecher und Kopfhörer | Klingt nach Instrumenten. **Knackt es noch?** Wenn ja: immer oder nur bei bestimmten Tönen, auch mit Kopfhörern? | 2026-12-29: Ausgabe besser, kein Knacken gehört. Chorklang ist zum Nachsingen ungeeignet, siehe [Wünsche](WUENSCHE-0.1.15.md) |
| L7 | Intonations-Trainer: Note auf der Klaviatur und durch Ziehen auf dem Notenblatt wählen, „Ton anhören“ | Schnell gewählt, Blatt stimmt | 2026-12-29: klappt |
| L8 | Noten → „Ansicht“ → „Stimmen zuordnen …“: Stimme duplizieren, zuordnen, „Noten bearbeiten“, eine Stimme aus einer zweiten Datei mit anderer Tonart ergänzen | Nur die Kopie ändert sich; die Tonart wird angeglichen; alle klingen zusammen | 2026-12-29: klappt |
| L9 | Noten → „Ansicht“ → „Schlüssel nach Tonlage“ bei einer tiefen Stimme | Bassschlüssel, wo es tief ist; bei anderen bleibt alles, wie es war | 2026-12-29: beim Üben ja; ein nach unten versetzter Song blieb im Violinschlüssel, siehe M4 |

## Die 15 wichtigsten Punkte (rund 45 Minuten)

| Nr. | Kurz | Punkt |
|---|---|---|
| 1 | Alte Daten sind nach dem Update noch da | A1 |
| 2 | Alles sichern und auf dem iPad zurückspielen | B6 |
| 3 | Prüfdateien auf einmal importieren, aus Paaren wird je ein Song | A2 |
| 4 | „Kombiniert“ ist auf dem iPhone gut lesbar | A3 |
| 5 | Noten abspielen: Klang, laufender Takt, Schleife | A5 |
| 6 | Notenblatt fotografieren, wird ein Song | A7 |
| 7 | Erinnerung kommt wirklich an | A9 |
| 8 | Mit dem Pencil zeichnen, Strich erscheint auf dem iPhone | B1, B2 |
| 9 | Einladung per QR-Code | C1 |
| 10 | Termin mit Zusage und Besetzung | C2 |
| 11 | Aufnahme und Striche der Leitung kommen beim anderen an | C4, C5 |
| 12 | Kalender-Abo auf dem iPhone | C7 |
| 13 | Gemeinsam blättern, auch mit kurzem Netzausfall | E1, E2 |
| 14 | Pedal und Tippen auf der Bühne | E3, E4 |
| 15 | Konto löschen mit einem Testkonto | C10 |

## Schon automatisch geprüft (muss niemand wiederholen)

- **Rechte** auf Ansagen, Lesebestätigungen, Aufnahmen, Striche, Besetzung, Probenplan, Führen, Termine und Umfragen als Leitung, Planer, Mitglied, Fremder und ohne Anmeldung; dazu jede Sammlung und jede Adresse der Zentrale einmal von außen
- **Abgleich** zwischen mehreren Geräten, auch offline, mit Konflikten und gegen eine Zentrale 0.1.4; Update von 0.1.3 und 0.1.4 mit Daten
- **Vollsicherung** mit Inhalt in jeder Tabelle: auf leerem und auf benutztem Gerät, zweimal hintereinander
- **Musik**: Wiederholungen, Auftakt, Bindungen, Vorzähler, Schleife, Übespur, B-, Es- und F-Instrumente
- **Import** von ChordPro, Akkorden über dem Text, OpenSong, OnSong, ZIP; Fotos drehen und zuschneiden
- **50 Personen gleichzeitig** hinter einer Internetadresse: alle Antworten kommen an, Umblättern braucht im Mittel 25 Millisekunden
- **Jede Seite** in sechs Größen, hell und dunkel, mit doppelter Schrift; Namen für die Vorlesefunktion, Tippflächen, Tabulatortaste
- Im Browser zu zweit: Pinnwand, Besetzung, Probenplan, Aufnahme, Striche, Kalender-Adresse, gemeinsam blättern; allein: Schleife, Übespur, Liederheft, Fotos, Tastenkürzel, Sicherung

## A. iPhone allein

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| A1 | App über die alte Version installieren. Alle fünf Bereiche öffnen, Gerät drehen, unter Einstellungen → Darstellung „Dunkel“ wählen | Alle Songs, Dateien und Setlisten sind da; nichts abgeschnitten, Leiste unten frei vom Home-Balken | |
| A2 | Songs → **+** → „Dateien wählen“: alle Dateien direkt in `pruefung`, ohne den Ordner `weitere` | Am Ende „1 bitte ansehen“; aus jedem „Paar“ ist ein Song geworden | |
| A3 | „Alle meine Entchen“ → „Kombiniert“ → Ansicht: alle vier Ansichten, Kapo 3, dann „Mein Instrument steht in B“ | Silben überdecken sich nicht; Kapo ändert nur Akkorde, B auch die Noten. **B danach wieder ausschalten** | |
| A4 | Songs → „bitte ansehen“ → „Oh! Susanna“, eine Silbe schieben. Danach „Stille Nacht“ öffnen | Antippen trifft gut, Tastatur verdeckt nichts; bei „Stille Nacht“ sagt die App, dass Text und Noten verschiedene Tonarten haben | |
| A5 | „Amazing Grace“ → Noten → ▷. Dann daneben Tempo 70 %, Vorzähler an, Schleife über zwei Takte | **Ton ist zu hören** (auch bei Stummschalter?), der goldene Takt läuft genau mit, die Schleife hat keine Lücke | |
| A6 | Menü neben ▷ → „Übespur“ → „Anhören“, dann „Als Audiodatei teilen“ | Eigene Stimme deutlich lauter; Datei geht z. B. in Nachrichten | |
| A7 | Songs → **+** → „Notenblätter fotografieren“: zwei echte Seiten aufnehmen (oder die Fotos aus `weitere`), drehen, zuschneiden, vertauschen, speichern | Ecken lassen sich mit dem Finger gut greifen; die Seiten sind scharf und in der richtigen Reihenfolge | |
| A8 | `weitere/Drei Lieder.zip` und `weitere/Unsicher …txt` importieren | Drei Songs; beim vierten fragt die App nach der Zeile „A“, die Ansicht ist verständlich | |
| A9 | Einstellungen → Erinnerungen einschalten, Termin in gut einer Stunde anlegen, „1 Stunde vorher“ wählen, App schließen | Das iPhone fragt erst jetzt nach Mitteilungen; die Erinnerung kommt; Antippen öffnet den Termin | |
| A10 | Vom linken Rand zurückwischen, auch in „Kombiniert“; danach einen Song bearbeiten und mit dem Pfeil verlassen | Seite folgt dem Finger, Noten verschieben sich nicht; Frage „Änderungen verwerfen?“ | |
| A11 | Üben → „Üben“, Metronom an, nach zwei Minuten beenden | Noten oder Text mit Uhr, Sitzung steht im Verlauf | |
| A12 | VoiceOver an: Song öffnen, „Ansicht und Tonart“, Bühne | Alle Knöpfe werden sinnvoll vorgelesen, das Blatt lässt sich schließen | |

## B. iPad mit Stift

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| B1 | „Morgenlied“ → PDF → „Anmerken“, mit dem Pencil zeichnen, Handballen auflegen, danach mit dem Finger ziehen | Strich unter der Spitze, Handballen stört nicht, der Finger bewegt nur die Seite | |
| B2 | In den Noten eines **Gruppensongs** zeichnen, iPad drehen, denselben Song auf dem iPhone öffnen (gleiches Konto) | Strich sitzt immer am selben Takt und ist nach Sekunden auf dem iPhone | |
| B3 | „Morgenlied“ → PDF → „Seiten einrichten“: „Automatisch“, eine Seite doppelt einfügen, dann auf die Bühne | Ränder sind weg, Schrift größer; die Seite kommt zweimal; in der normalen Ansicht ist alles wie vorher | |
| B4 | Songs auswählen → „Liederheft“, je Song Text, Noten oder PDF wählen, PDF erstellen und ausdrucken | Sieht gedruckt gut aus: Deckblatt, Inhalt, Seitenzahlen, Ränder | |
| B5 | Songs, Setliste und „Kombiniert“ quer ansehen | Platz ist sinnvoll genutzt | |
| B6 | Auf dem iPhone Einstellungen → Sicherung → „Alles sichern“, Datei per AirDrop aufs iPad, dort „Sicherung zurückspielen“ | Vorschau zeigt sinnvolle Zahlen; danach sind Songs, Dateien und Setlisten da, Vorhandenes ist unverändert | |

## C. Zu zweit

Anna leitet die Gruppe, Bert ist Mitglied.

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| C1 | Anna zeigt die Einladung am Computer, Bert scannt den QR-Code mit der Kamera-App; danach noch einmal in der App über Gruppen → **+** | „In Songvelope öffnen“ startet die App, Konto anlegen, Gruppe erscheint | |
| C2 | Anna legt einen Termin an und trägt die Besetzung ein („Alle eintragen“); Bert sagt im Flugmodus zu, Flugmodus aus | Antwort kommt nach; Besetzung ist auf einen Blick verständlich | |
| C3 | Anna schreibt eine Ansage, Bert tippt auf „Gelesen“ | Bert sieht sie auf Home; Anna sieht nach Sekunden, wer gelesen hat | |
| C4 | Bert nimmt mit „Sprachmemos“ etwas auf, legt es bei einem Gruppensong unter „Dateien“ ab und teilt es. Anna hört es, dann im Flugmodus noch einmal | Fortschritt ist zu sehen; Ton stimmt; spielt auch ohne Netz | |
| C5 | Anna zeichnet in den Noten über „Ebenen“ → „Für … zeichnen“, Bert zeichnet selbst und blendet beide Ebenen einzeln aus | Annas Striche sind bei Bert, seine nicht bei ihr. Ist „Ebenen“ leicht zu finden? | |
| C6 | Probe mit drei Songs: Zeiten setzen, umsortieren, „Jetzt dran“ → „Weiter“; Bert legt die Songs in seine Übeliste | Bert sieht den Wechsel nach Sekunden. Hilft der Plan in einer echten Probe? | |
| C7 | Bert: Gruppen → Termine → „Im Kalender abonnieren“, danach die Adresse sperren | iPhone-Kalender zeigt alle Termine mit richtiger Uhrzeit; nach dem Sperren keine neuen mehr | |
| C8 | Anna führt einen eigenen Song zusammen und gibt die Fassung „Kombiniert“ der Gruppe; dazu mehrere Songs auf einmal | Bert sieht „Kombiniert“, ohne selbst zusammenzuführen; das Original ist noch da | |
| C9 | Setliste löschen und aus Gruppe → Verwaltung → Papierkorb holen; App fünf Minuten im Hintergrund lassen, während der andere etwas ändert | Setliste ist bei beiden wieder da; die Änderung kommt nach wenigen Sekunden | |
| C10 | Mit einem **Testkonto**: Einstellungen → Sicherheit → „Konto löschen“ | „Konto gelöscht“, Songs bleiben lesbar | |

## D. Am Computer

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| D1 | https://ssc.t-velope.cc in Safari und Chrome öffnen, Noten ansehen und abspielen, zweites Mal öffnen | Beim zweiten Mal deutlich schneller; Noten wie auf dem iPhone, Ton ist da | |
| D2 | **F1** drücken, die Kürzel ausprobieren: Alt + 1 bis 5, Strg/⌘ + K, Strg/⌘ + E, Strg/⌘ + S | Alles geht ohne Maus; kein Kürzel stört den Browser | |
| D3 | Setliste mit vergangenem Datum anlegen, dann neue Setliste → „Songs hinzufügen“ → „Vorschläge“ | „2-mal, zuletzt am …“ ist richtig; sind die Vorschläge brauchbar? | |
| D4 | Setliste → Ablaufplan als PDF; Setliste als Vorlage, daraus eine neue, mit einem Termin verbinden | Deutsch beschriftet; neue Setliste hat dieselben Einträge | |
| D5 | „Passwort vergessen“ mit dem eigenen Konto | E-Mail kommt an, nicht im Spam | |
| D6 | Mit leerer Bibliothek (neues Testkonto) starten, ersten Song hinzufügen; Hilfe lesen | Guter erster Eindruck; Hilfe ist verständlich | |

## E. Auf der Bühne

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| E1 | Anna: Bühne → Menü → „Für … führen“, blättert durch eine Setliste; Bert tippt auf Home auf „Folgen“ | Bert ist ohne spürbare Verzögerung an derselben Stelle, auch wenn sein Gerät größer oder kleiner ist | |
| E2 | Bert blättert selbst und steigt wieder ein; dann bei Bert 20 Sekunden Flugmodus | „Du blätterst selbst“, „Wieder folgen“; ohne Netz bleibt sein Song stehen, danach geht es weiter | |
| E3 | Song mit Noten: rechts, links und in der Mitte tippen; „Morgenlied“ mit „Halbe Seiten“ | Blättert um ganze Zeilen, keine ist durchgeschnitten; goldene Linie zwischen den Seitenhälften | |
| E4 | Fußpedal koppeln, unter Einstellungen → „Fußpedal und Tasten“ testen und eine Taste umlegen, dann eine Setliste durchblättern | Testseite zeigt die Taste an; Pedal blättert in Text, Noten und PDF | |
| E5 | Große Notiz anlegen („Kapo 2, leise anfangen“); Weiß auf Schwarz und Schwarz auf Weiß im dunklen Raum | Notiz ist aus zwei Metern lesbar. Welche Darstellung ist angenehmer? | |
| E6 | Bühne 30 Minuten offen lassen, Akkustand vorher und nachher notieren | Bildschirm bleibt an, Gerät wird nicht warm | |

## Entscheidungen für dich

Am 2026-12-26 hat Thomas die Empfehlungen übernommen (☑). Offen sind nur noch die mit ☐, bis sie am iPhone zu sehen waren.

| | Frage | Empfehlung |
|---|---|---|
| ☑ | Klang beim Abspielen: einfache Töne lassen, oder eine Klangdatei mit echten Instrumenten (rund 30 MB, freie Lizenz)? | Erst A5 anhören; für das Üben reichen die Töne |
| ☑ | Datenschutzerklärung nach den Entwürfen [0.1.4](entwuerfe/datenschutz-0.1.4.md) und [0.1.5](entwuerfe/datenschutz-0.1.5.md) ändern | Ja; am 2026-12-26 veröffentlicht |
| ☑ | Dürfen in einem Chor alle Mitglieder Aufnahmen teilen? Heute dort nur die Leitung, in Bands alle | So lassen, bis jemand fragt |
| ☑ | Dürfen Mitglieder selbst Termine vorschlagen? Heute nur Leitung und Planer | Erst einmal nein |
| ☑ | „Gelesen“ sehen nur die Leitung und man selbst. Soll es die ganze Gruppe sehen? | Nein |
| ☑ | Soll die kombinierte Fassung beim Geben gleich Standard der Gruppe werden? Heute wählt das die Leitung | Nein, das Original zuerst |
| ☑ | Soll ein Song mit Text und Noten immer mit „Kombiniert“ aufgehen? Heute nur, wenn er zusammengeführt wurde | So lassen |
| ☑ | Bühne: Weiß auf Schwarz als Vorgabe? | Ja, seit 2026-12-27; Schwarz auf Weiß steht unter Einstellungen → „Bühne“ |
| ☑ | Tippen am Rand blättert auch bei Text | Behalten |
| ☑ | App-Symbol | Eigenes Symbol von Thomas, eingebaut am 2026-12-27 |
| ☐ | Store-Texte ansehen (App-Repo, `docs/entwuerfe/appstore`) | Geschmackssache; die Bilder werden vor dem Store neu gemacht |
