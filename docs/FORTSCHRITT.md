# Fortschritt

**Status: frei** (2027-01-02). 0.1.18 ist live. TestFlight-Build 20 (App 724112f) enthält zusätzlich die Teile W, X und Y der Prüfliste, sie sind noch nicht veröffentlicht.

**Als Nächstes:** Thomas prüft mit TestFlight-Build 20 zuerst X1, X2 und Y1 bis Y4, danach folgt das Release 0.1.19. Weiter offen sind die Teile P bis W der [Prüfliste](PRUEFLISTE.md), dazu N3, N4, N7, N8. Zuerst V1 bis V4 und V9, R1 bis R5 und S1 bis S3. Offen sind außerdem die Registerprüfung des Namens, der App-Name im App Store und die Datenbank im Browser ([BROWSER-DATENBANK.md](BROWSER-DATENBANK.md)).

**Bühne auf dem iPad (2027-01-02, nach 0.1.18, noch nicht veröffentlicht):** App 724112f. Nur die App, an der Zentrale nichts geändert, keine Migration, keine neuen Pakete, Vertrag unverändert. Entscheidung 237, [Prüfliste Teil Y](PRUEFLISTE.md).

| Thema | Geprüft |
|---|---|
| Setliste neben dem Song: mit Titeln, nur Nummern, ausgeblendet, gemerkt; der Song behält seine Stelle | `setlist_stage_list_test.dart`, Browser bei 1180 × 820 (`liste19.sh`) |
| Liedtext und Akkorde in der Spaltenansicht in den Farben der hellen Bühne; vorher weiß auf weiß | `setlist_stage_list_test.dart` hell und dunkel, Browser |

- Gesamtläufe: App 1405 grün, 2 übersprungen; Server 1016 grün, 8 übersprungen (ohne Paket und Image).
- **Nicht geprüft:** echtes iPad; die neuen Texte hat kein Muttersprachler gelesen.

**Papierkorb, Akkordmuster, Stimmen, Sounddateien (2027-01-02, nach 0.1.18, noch nicht veröffentlicht):** App ecbdc28. Nur die App, an der Zentrale nichts geändert, keine Migration, Datenbank weiter Version 12, keine neuen Pakete, Vertrag unverändert. Entscheidungen 230 bis 236, [Prüfliste Teil X](PRUEFLISTE.md).

| Thema | Geprüft |
|---|---|
| Papierkorb: löschen, zurückholen, Frist, Setliste mit Reihenfolge und Dateien | `own_trash_test.dart`, `set_versions_test.dart`, Browser (`w19.sh`) |
| Akkordmuster: Vorschläge, andere Songs, Tonart, Kapo, ausblenden | `chord_patterns_test.dart`, `chord_patterns_screen_test.dart`, Browser |
| Stimmen zusammenführen, gleiche Noten einmal | `merge_parts_test.dart`, `song_menu_test.dart`, Browser |
| Sounddateien je Stimme mit Namen, andere leise, Tempo | `practice_playback_test.dart`, `song_menu_test.dart`, Browser (WAV im ZIP) |
| Songmenü ohne Scrollen auf 375 × 667, neue Blätter bei 320 px und doppelter Schrift in fünf Sprachen | `song_menu_test.dart`, `studio_design_test.dart` |

- Der Seitentest fand einen Fehler vor dem Push: Bei großer Schrift nahm die Musterzeile den Noten den Platz. Der Browser fand weiße Symbole auf weißem Grund in Blättern aus dem Songmenü. Beides behoben, mit Test.
- Gesamtlauf: App 1402 grün, 2 übersprungen; der erste Lauf war rot, weil ein älterer Test auf dem vollen Rechner zu kurz wartete (nur der Test geändert). Server unverändert, deshalb nicht neu gelaufen.
- Der Swift-Code für M4A baut (TestFlight-Builds 19 und 20, 2027-01-02).
- **Nicht geprüft:** ob er am iPhone richtig umwandelt (X1, X2); schlägt das fehl, entsteht WAV. Der Kotlin-Code für Android ist noch nie gebaut worden. Echtes iPhone, iPad und Android; Papierkorb der privaten Bibliothek mit einer echten Zentrale im Browser; die neuen Texte hat kein Muttersprachler gelesen.
- Grenzen: Sounddateien gibt es nur für Songs mit Noten. Haben zwei Stimmen zur selben Zeit verschiedenen Text, behält die neue Stimme den der höheren. Akkordmuster stehen nicht im PDF.

**Ausgeschriebene Noten, Setlisten, Organisationen (2027-01-01, nach 0.1.18, noch nicht veröffentlicht):** App 4fa3d76. Nur die App, an der Zentrale nichts geändert, keine Migration, keine neuen Pakete, Vertrag unverändert. Entscheidungen 226 bis 229, [Prüfliste Teil W](PRUEFLISTE.md).

| Thema | Geprüft |
|---|---|
| Noten ausschreiben: Reihenfolge, Klammern, D.C. al Fine, Silben je Strophe, Taktzahlen des Originals | `written_out_test.dart`, Browser (`aus.sh`) |
| Schalter in Songansicht und Bühne, Vorliebe für alle Songs, Wiedergabe, Striche in jeder Strophe | `notation_view_test.dart`, `written_out_stage_test.dart`, Browser |
| Setlisten aller Gruppen, die den Song haben, mit deren Ausgabe | `local_groups_screen_test.dart` |
| Überschrift je Organisation in den Gruppenauswahlen | `local_groups_screen_test.dart` bei 375 px und bei 320 px mit großer Schrift |

- Der erste Browserlauf fand einen Fehler, den die Tests nicht sahen: Verovio hängte Akkorde und Strophennummern aller Strophen an den ersten Takt mit derselben Nummer. Behoben, der Test prüft jetzt eindeutige Nummern.
- Text und Noten nutzen dieselbe Reihenfolge (`sung_order.dart`). Dadurch ändert sich in Randfällen auch die Textansicht, zum Beispiel bei drei Strophen über einer zweimaligen Wiederholung.
- Gesamtläufe: App 1362 grün, 2 übersprungen; der erste Lauf war rot, weil ein Test die doppelten Taktnummern noch erwartete. Server 1016 grün, 8 übersprungen (ohne Paket und Image).
- **Nicht geprüft:** echtes iPhone, iPad und Android; zwei Organisationen und die Setlistenauswahl im Browser mit einer echten Zentrale; Updates und Kreuztest (erst vor einem Release); echte Lieder mit ungewöhnlichem Ablauf.

**0.1.18 veröffentlicht und live (2027-01-01):** App b4ef88c, Server 0c5aef8, TestFlight-Build 18. Enthält Gruppen auf diesem Gerät, Griffe zu Akkorden, „Songs mit KI digitalisieren“ und den ABC-Import. An der Zentrale nur die Web-App und die Versionsnummer, keine Migration. Entscheidungen 210 bis 225, [Prüfliste Teil U und V](PRUEFLISTE.md).

| Thema | Geprüft |
|---|---|
| Griffe für 14 Instrumente, Stimmungen, Kapo, Linkshänder | `chord_grips_test.dart`, `chords_screen_test.dart` |
| Tipp auf Akkorde in Text und Noten, langes Drücken auf der Bühne | `stage_gestures_test.dart`, Browser (`akk.sh`) |
| Üben → „Akkorde“ in beide Richtungen | `chords_screen_test.dart`, Browser mit fünf Instrumenten |
| KI-Anweisung: kopieren, Antwort prüfen, importieren | `ai_songs_test.dart`, `ai_songs_screen_test.dart`, Browser mit einer nachgebauten Antwort |
| ABC mit mehreren Stimmen, Text und Wiederholungen | `abc_score_test.dart`, `import_queue_test.dart` |

- Gesamtläufe: App 1345 grün, 2 übersprungen; Server 1024 grün mit Paket und Image; Updates mit Daten von 0.1.0 bis 0.1.17 grün; Kreuztest mit 0.1.17 in beide Richtungen grün.
- Der erste volle App-Lauf war rot: Das Beispiel in der KI-Anweisung hatte einen Titel und verstieß damit gegen Vertrag A2. Der Titel ist entfernt, Vertrag und Schutztest sind unverändert.
- Browserläufe: `rueck14.sh` und `bib.sh` scheiterten einmal am bekannten Datenbankfehler und waren beim zweiten Mal grün. Messung zum Update im Browser: BROWSER-DATENBANK.md.
- Live: Datensätze unverändert, Web-App bytegleich mit dem geprüften Bau. Sicherung davor: `/var/backups/umzug/2027-01-01/ssc-0.1.18/daten.tgz` und `docker-compose.yml.bak-2027-01-01-0.1.18`.
- **Nicht geprüft:** echtes iPhone, iPad und Android; eine echte KI mit einem echten Notenblatt; die Griffe hat kein Musiker durchgesehen; die neuen Texte hat kein Muttersprachler gelesen.
- Homepage und Store-Texte sind unverändert.

**Gruppen auf diesem Gerät (2027-01-01, Teil von 0.1.18):** Nur die App, an der Zentrale nichts geändert, keine neuen Pakete. Datenbank der App Version 12. Vertrag A8 der App mit Zustimmung von Thomas geändert. Entscheidungen 210 bis 218, [Prüfliste Teil U](PRUEFLISTE.md).

| Thema | Geprüft |
|---|---|
| Zuordnen, mehrere Gruppen, Umbenennen, Löschen, Zusammenführen und Trennen von Songs, Kopie einer Setliste | `local_groups_test.dart` |
| Umstellung der Datenbank 11 → 12, „Alles sichern“ und zurück | `db_upgrade_test.dart` mit dem Aufbau von Version 11, `full_backup_test.dart` |
| Ohne Zentrale nur Gruppen auf dem Gerät, ohne Mitglieder (Vertrag A8) | Schutztest in `studio_design_test.dart` |
| Auswahl mit Ort, neuer Song bei gewählter Gruppe, Songs einer Setliste anbieten | `local_groups_screen_test.dart` |
| Übertragen auf eine von zwei Zentralen, zweites Mal ohne Doppelte | `local_groups_screen_test.dart`, Browser |
| Private Bibliothek an und aus | `test/sync/editions_test.dart` gegen eine echte Testzentrale |
| 320 dp, große Schrift, fünf Sprachen | `studio_design_test.dart`, `languages_test.dart`, Browser bei 320 px |
| Ohne, mit einer und mit zwei Zentralen | Browser (`lokal.sh`) |

- Volle Läufe: App 1303 grün, 2 übersprungen (Commit 3885653), Server 1016 grün, 8 übersprungen.
- **Nicht geprüft:** echtes iPhone, iPad und Android; die neuen Texte hat kein Muttersprachler gelesen.

**0.1.17 veröffentlicht und live (2027-01-01):** App 250116a, Server 312dc50, TestFlight-Build 17 angenommen. Enthält Recht, Notenansicht für PDF und Bilder, Import, Kapo, Tabulatur, den neuen Namen und drei neue Sprachen. Entscheidungen 202 bis 209, [Prüfliste Teil T](PRUEFLISTE.md).

| Thema | Geprüft |
|---|---|
| App auf Spanisch, Französisch, Italienisch samt „Verstehen“ und den Fragen von iOS | `languages_test.dart` (Schlüssel, Platzhalter, Plural), `studio_design_test.dart` (320 dp, große Schrift), Browser (`sprachen.sh`) |
| Do Re Mi als dritte Schreibweise, Import von Blättern in diesen Sprachen | `spelling_test.dart`, `text_import_test.dart` |
| Serverseiten, Einladungen, Mails, Anleitungen | Servertests, Browser in fünf Sprachen bei 320 px, hell und dunkel (`anleitung.sh`) |
| Mails in der Sprache der App (`Accept-Language`), vorher immer Englisch | `api_language_test.dart` |
| Name Songvelope, Homepage in de und en | Adressen live geprüft, alte leiten weiter |

- Gesamtläufe: App 1286 grün, 2 übersprungen; Server 1024 grün mit Paket und Image; Updates mit Daten von 0.1.0 bis 0.1.16 grün; Kreuztest mit 0.1.16 in beide Richtungen grün.
- Browserläufe: `wuensche15.sh` und `stimmen14.sh` kannten die Frage nach dem Interpreten noch nicht, Skripte ergänzt, danach grün. `gastorg.sh` verfehlte einmal einen Schalter, danach dreimal grün. Datenbankfehler im Browser: siehe BROWSER-DATENBANK.md.
- Im ersten Gesamtlauf fanden die Tests einen Fehler der neuen Sprachen: Die rechte Seite einer Zeile richtete sich nach dem Bildschirm statt nach der Zeile. Behoben in 250116a.
- **Nicht geprüft:** kein Muttersprachler hat die Übersetzungen gelesen; echtes iPhone, iPad und Android; ein echter Mailanbieter; Start auf echten Mac- und Windows-Rechnern, ARM-Paket und NAS.
- Image: seit dieser Version unter `ghcr.io/tvyzqx/songvelope-server` **und** dem alten Namen, beide ohne Anmeldung abrufbar (geprüft). Die Live-Zentrale nutzt den neuen Namen.
- Live: Datensätze unverändert, dazu drei leere Tabellen (`content_reports`, `terms_acceptances`, `terms_versions`), Web-App bytegleich mit dem geprüften Bau. Sicherung davor: `/var/backups/umzug/2027-01-01/ssc-0.1.17/daten.tgz` und `docker-compose.yml.bak-2027-01-01-0.1.17`.
- Homepage: Songvelope seit 2027-01-01 live, nur die Songvelope-Seiten wurden ausgerollt.

**Import, Kapo, Tabulatur, Symbol (2026-12-31):** App d9b55d3, Teil von 0.1.17. Keine Migration, keine neuen Pakete, an der Zentrale nur das Logo. Entscheidungen 196 bis 201, [Prüfliste Teil S](PRUEFLISTE.md).

| Thema | Geprüft |
|---|---|
| Import von Text: Titel, Interpret, Tonart, Kapo, Tabulatur; fehlt ein Name, wird gefragt | `capo_test.dart`, `song_names_test.dart`, Browser (`import18.sh`) |
| Akkordtext aus PDF, das PDF bleibt am Song | `pdf_sheet_text_test.dart`, Browser mit zwei von Chromium gedruckten Blättern |
| Kapo des Originals: Griffe anzeigen, im Editor angeben, in Fassungen und Setlisten übernehmen | `capo_test.dart`, `key_capo_test.dart`, `set_versions_test.dart`, Browser |
| Tabulatur unter den Noten für Gitarre, Bass, Ukulele | `tab_sheet_test.dart`, `tab_choice_test.dart`, Browser |
| Symbol auf Creme in App und Zentrale | Vorschau in der Nextcloud, Browser |

- Volle Läufe: App 1240 grün, 2 übersprungen (Commit d9b55d3), Server 1009 grün, 8 übersprungen.
- **Nicht geprüft:** echtes iPhone, iPad und Android, eine echte Datei von Ultimate Guitar. Die Beispiele sind nachgebaut.
- Das Symbol der Homepage ist unverändert, das braucht eine eigene Freigabe.

**PDF und Bilder als Notenansicht (2026-12-31):** App bc78ca5 auf `main`, gepusht am 2026-12-31 zusammen mit der Umbenennung, Teil von 0.1.17. Die Repos heißen seitdem Songvelope und songvelope-server, alte Adressen leitet GitHub weiter. Keine Migration, keine neuen Pakete, an der Zentrale nichts geändert. Entscheidungen 187 bis 195, [Prüfliste Teil R](PRUEFLISTE.md).

| Thema | Geprüft |
|---|---|
| Bühne für PDF und Bilder: zwei Seiten, halbe Seiten, Regler, Lesezeichen | `stage_*_test.dart`, `sheet_pages_test.dart`, Browser hoch und quer |
| Fotos: Rand finden, Ecken ziehen, Schatten entfernen, ein Stück oder einzelne Songs | `photo_*_test.dart`, Browser |
| Viele Dateien, Titel aus Namen, mehrere Songs zugleich bearbeiten | `import_queue_test.dart`, `file_title_test.dart`, Browser mit 203 PDFs |
| Liederbuch in Songs teilen | `book_split_test.dart`, Browser mit 60 Songs aus 129 Seiten |
| Stift auf der Bühne, Stempel, Text, Sprünge, eigene Ränder | `page_marks_test.dart`, Browser hoch und quer |
| Seiteneinstellungen auf den eigenen Geräten | `calendar_sync_test.dart` gegen eine echte Zentrale |
| Umzug aus forScore | `forscore_test.dart`, Browser mit einem echten Export (119 Songs, 3 Setlisten) |

- Voller Lauf der App: 1205 Tests grün, 2 übersprungen (Commit bc78ca5).
- **Nicht geprüft:** echtes iPhone, iPad und Android. Der Scanner für iOS (Swift) wurde nie gebaut: zuerst einen Build machen und R1 prüfen.
- Vor dem Veröffentlichen noch `app-voll.sh`, `volltest.sh` und `alles.sh`, auch den Kreuztest mit älteren Apps.
- Nur im Browser: seltener Absturz nach dem Teilen eines großen Buchs, [Untersuchung](BROWSER-DATENBANK.md).
- Bekannt: Eine Setliste aus forScore, die auf ein Lesezeichen in einem Buch zeigt, bekommt das ganze Buch.

**Rechtliches, Teil von 0.1.17 (2026-12-31):** App b54fccc, Server auf `main`, mit 0.1.17 veröffentlicht. Zwei Migrationen (`1801500000_legal`: `terms_acceptances`, `content_reports`; `1801600000_terms_wording`: `terms_versions`, Weg der Zustimmung), Schema der App unverändert. **Zuerst lesen: [Vertrag](VERTRAG.md).** Entscheidungen 173 bis 185, [Prüfliste Teil Q](PRUEFLISTE.md), Anleitung [Rechtliches](anleitung/rechtliches.de.md).

| Thema | Geprüft |
|---|---|
| Rechtstexte auf der Zentrale mit Vorlagen, Zustimmung mit Fassung | `legal_test.dart`, Browser (`recht.sh`, breit hell und schmal dunkel) |
| Inhalte melden, sperren, freigeben, löschen | `content_reports_test.dart`, Browser |
| Einrichtung mit Pflichthaken für Betreiber (fehlt er in einer Anfrage, geht sie weiter) | `legal_test.dart`, Browser |
| Postfach auf `/operator`, Bestätigung per E-Mail-Link mit Zustimmung, Nachweis mit Wortlaut | `mail_confirmation_test.dart`, Browser (`mail.sh`) |
| Vertrag: jede Zusage hat ihren Schutz | `contract_test.dart` in beiden Repos |
| App: keine Beispiellieder, Hinweis auf Rechte, feste Seiten der App, Angaben des Betreibers mit Kennzeichnung | `legal_links_test.dart`, `song_rights_test.dart`, Browser (`neu18.sh`) |
| „Gruppen“ nur mit Zentrale, sonst „Planung“ auf Home | `studio_design_test.dart` |
| Gehörschutz, Bestätigung vor „Gemeinsam singen“, Teilen-Hinweis überall | `sing_along_test.dart`, `guests_screen_test.dart`, `group_rules_test.dart` |

Volle Läufe am 2026-12-31: App 1152 Tests grün. Server 1013 grün, dazu ein Fund (eine Abfrage fehlte in der Beschreibung der Schnittstelle, ergänzt und einzeln grün). Updates mit Daten von 0.1.0 bis 0.1.16 grün. Neue App an alter Zentrale grün. Alte App an neuer Zentrale: ein Test zur Bühne und im Browser `gastorg.sh` fielen unter Last aus, einzeln wiederholt grün (dreimal und einmal). Nicht geprüft: echtes iPhone, echter Mailanbieter.

**0.1.17, Stand vom 2026-12-30:** App 170c0a2, bis dahin ohne Migration. Umfang: [Wünsche für 0.1.17](WUENSCHE-0.1.17.md), Entscheidungen 164 bis 172.

- Gesamtläufe: App 1134 grün, 2 übersprungen; Server 990 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.16 grün; Kreuztest mit 0.1.16 in beide Richtungen grün (Server, Update und Kreuztest mit dem inhaltsgleichen Commit 85ff694); zehn Browserläufe ohne Befund.
- **Nicht geprüft:** echtes iPhone. Die eigene Stimme im Kopfhörer (Swift und Kotlin) wurde hier nicht einmal gebaut. Dass die Lücken in der Stimme weg sind, ist nicht belegt: Mit künstlicher Stimme hatte auch 0.1.16 keine.
- Offen: Die Web-App kann beim Neuladen oder mit zweitem Tab an ihrer Datenbank scheitern, solange diese angelegt wird; Ursache des „PAGEERR Error“, [Untersuchung](BROWSER-DATENBANK.md).
- Fallen: `stimmen14.sh` und `rueck14.sh` teilen sich eine Testzentrale, nie zugleich laufen lassen. Browserläufe nicht neben den Docker-Tests. Steht die Maus auf einem Symbolknopf, schließt das erste Escape nur den Tooltip. `skripte/alles.sh <version> <name>` macht alle Läufe nacheinander.

**0.1.16 veröffentlicht und live (2026-12-30):** App 5ec1e07, TestFlight-Build 16 angenommen, keine Migration, am Server nur Doku. Umfang: [Wünsche für 0.1.16](WUENSCHE-0.1.16.md), Entscheidungen 158 bis 163.

| Thema | Geprüft |
|---|---|
| Notenseite neu geordnet, Tipp wählt die Stelle und springt beim Abspielen, Transponieren mit „Als Fassung speichern“ | `notation_view_test.dart` (auch 320 dp und doppelte Schrift), Browser (`neu16.sh`) |
| Mitsingen und Übungen auf Notenlinien | `staff_notes_test.dart`, `sing_along_test.dart`, Browser mit künstlicher Stimme |
| Tonerkennung schneller | `voice_pitch_test.dart`, künstliche Klänge: neuer Ton 77 → 33 ms bei Stücken von 1024 Samples, 186 → 100 ms bei 4410 |
| Auswahl im Titel, kleine gelbe Marken | `library_title_test.dart`, Browser |

- Gesamtläufe: App 1118 grün, 2 übersprungen; Server 990 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.15 grün; Kreuztest mit 0.1.15 in beide Richtungen grün; neun Browserläufe ohne neuen Befund.
- **Nicht geprüft:** echtes iPhone, also auch nicht, wie groß dort die Tonstücke sind und wie viel schneller es wirklich ist; `oeffentlich.sh`.
- Live: Datensätze unverändert. Sicherung davor: `/var/backups/umzug/2026-12-30/ssc-0.1.16/daten.tgz` und `docker-compose.yml.bak-2026-12-30-0.1.16`.
- Offen: In dichten Übungen berührt ein Vorzeichen den Hals der Note davor (`sing_band.dart`), für die nächste Version.
- Offen: In `bib.sh` meldet die Seite manchmal einen Fehler ohne Text („PAGEERR Error“), auch mit 0.1.15; Ursache unbekannt, kein sichtbarer Schaden.
- Fallen: Ein Neustart leert `/tmp`; `skripte/browser-einrichten.sh` baut den Browserordner neu auf. `build-all.sh` immer mit `SERVER_VERSION=<version>` aufrufen, sonst heißen die Pakete „-dev+…“; so geschehen bei 0.1.16, nach etwa drei Minuten ersetzt, ein Image entstand daraus nicht.

**0.1.15 veröffentlicht und live (2026-12-30):** App fa45bfb und Server auf `main`, TestFlight-Build 15 (Build 14 war noch 0.1.14). Zwei Migrationen (`1801300000_octaves`, `1801400000_copies`), Schema der App 11 (`organizations.copies`).

| Thema | Geprüft |
|---|---|
| Übungen: Pause zum Atmen, nächster Anfangston, Referenz mit Lautstärke vor dem Start | `vocal_exercise_test.dart` (alle Übungen, alle Pausen), `sing_along_test.dart`, Browser (`w15b.sh`) |
| „Verstehen“: 64 Karten, 21 Probleme, de und en, Quelle im App-Repo `tool/learn` | `learn_test.dart` (beide Sprachen gleich, Ziele und Klänge vorhanden, Tonnamen folgen H und B), Browser |
| Stimmgerät: eigene Messung ab 26 Hz, Zeiger oder Streifen, 17 Stimmungen, Kammerton, Referenzton | `tuner_pitch_test.dart` (jeder Ton von H0 bis C7 auf 1,5 Cent), `tuner_screen_test.dart`, Browser mit künstlicher A-Saite: 24 Cent zu tief erkannt, danach „Gestimmt“ |
| Kopieren aus der Gruppe, Regel auf drei Ebenen ([Konzept](VERWALTUNG.md)) | `manage_test.dart`, `group_rules_sync_test.dart` gegen eine echte Zentrale, Browser |
| Betreiberseite mit Organisationen, Konten, Regeln | `manage_test.dart` (jede Rolle wird abgewiesen, keine Titel, keine privaten Bibliotheken), Browser breit und schmal (`verwaltung.sh`) |
| Seite für Admins einer Organisation | `organization_screen_test.dart`, Browser (`gastorg.sh`, `w15b.sh`) |

- Gesamtläufe: App 1087 grün, 2 übersprungen; Server 990 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.14 grün; App 0.1.14 gegen die neue Zentrale und neue App gegen Zentrale 0.1.14 grün (der neue Test zu den drei Ebenen einzeln wiederholt, dort entscheidet wie früher nur die Gruppe). Browser: `wuensche15.sh`, `stimmen14.sh`, `rueck14.sh`, `gast.sh`, `gastorg.sh`, `bib.sh`, `w15b.sh`, `verwaltung.sh`.
- Live: Daten unverändert, Web-App bytegleich, Verwaltungswege von außen ohne Anmeldung abgewiesen. Sicherung davor: `/var/backups/umzug/2026-12-30/ssc-0.1.15/daten.tgz` und `docker-compose.yml.bak-2026-12-30-0.1.15`.
- Behoben nebenbei: Die Geläufigkeitsübungen liefen wegen eines falsch geschriebenen Notenwerts in Vierteln, jetzt in Achteln.
- **Nicht geprüft:** echtes iPhone, Stimmgerät mit echten Instrumenten, `oeffentlich.sh` (am Mitsingen für Gäste ist nichts geändert). Die Karten hat noch keine Fachperson gelesen.
- Fallen: Die Messung des Stimmgeräts braucht lückenlose Tonstücke; wer Stücke auslässt, bekommt falsche Töne. Beim vollen App-Lauf nichts anderes laufen lassen.

**0.1.15, erster Teil (2026-12-29):** Noten stabil, ein Reiter „Stimmen“, H und B, Gesang als Klavier, App 69cc2a9.

| Thema | Geprüft |
|---|---|
| Noten blieben weiß. **Hauptursache belegt:** War das Notenprogramm fertig, bevor das letzte Skript der Seite da war, ging das Startsignal verloren (mit 200 ms Verzug 5 von 5 Mal weiß, jetzt 0 von 25) | Nachbau in Chromium, `skripte/noten_wettlauf.js`; Dauer: `noten_dauer.js` |
| Dazu: belegter Port ließ den Start ewig warten, ein geschlossener Server oder eine beendete Webansicht wurden nicht bemerkt; jetzt eigener Server, Zeitgrenzen, zwei Neuversuche, dann „Nochmal versuchen“ mit Kennung | `notes_page_test.dart` |
| Dauer bis die Noten stehen: 1,1 → 0,5 s, bei gebremstem Prozessor 2,7 → 1,2 s, sobald eine Seite vorgeladen ist | Chromium; **iPhone nicht gemessen** |
| Reiter „Stimmen“ zeigt die Spuren mit ihren Dateien, alte Stimmen bleiben; „Meine Stimme“ gilt auch in Gruppen | `parts_test.dart`, Browser (`stimmen14.sh`, `wuensche15.sh`) |
| H und B nur in der Anzeige, auch Notenbild, Druck, PDF, Gästeseite; Hinweis im Editor; Einführung fragt nach Schreibweise und Klang | `spelling_test.dart`, Browser |
| Gesang als Klavier, umstellbar | `playback_schedule_test.dart` |
| Transponieren bis drei Oktaven, Schlüssel folgt ab einer Oktave | `key_capo_test.dart`, `auto_clef_test.dart`, `versions_test.dart`, `versions_sync_test.dart` |

- Gesamtläufe: App 1040 grün, 2 übersprungen; Server 982 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.14 grün; App 0.1.14 gegen die neue Zentrale und neue App gegen Zentrale 0.1.14 grün. Browser: `rueck14.sh`, `stimmen14.sh`, `gast.sh`, `gastorg.sh`, `bib.sh`, `wuensche15.sh`.
- Teil L der Prüfliste hat Thomas am 2026-12-29 beantwortet.
- **Nicht geprüft:** echtes iPhone, vor allem die vorgeladene Notenseite (sie wird beim Öffnen übernommen; zeichnet sie nicht binnen 2 Sekunden, kommt eine frische).
- Falle: Eine Bezeichnung für Akkord, Tonart oder Ton immer durch `spelled()` schicken, Gespeichertes nie.

**0.1.14 veröffentlicht und live (2026-12-29):** Rückmeldungen nach dem Party-Modus, App 6488234, TestFlight-Build 13 angenommen, keine Migration, Schema der App unverändert (10).

| Thema | Geprüft |
|---|---|
| „Zu einer Setliste hinzufügen“ tat nichts, solange „Sets“ seit dem Start nicht offen war (Songmenü und Mehrfachauswahl); jetzt auch „Neue Setliste“ | nachgestellt, `songs_screen_test.dart`, Browser |
| Akkorde ohne Text stehen auseinander, weiter bei einer Lücke im Original; App, PDF, Gästeseite | `chord_words_test.dart`, Browser (`rueck14.sh`) |
| Übungen: Beispielseite, dann bildschirmfüllend mit Punkt für die Stimme; Intonation mit Notenblatt, Klaviatur, „Ton anhören“ | `sing_along_test.dart`, `auto_clef_test.dart`, Browser mit künstlichem Mikrofon |
| Schlüssel nach Tonlage, in Songs wählbar | `auto_clef_test.dart` |
| Echte Instrumente (Fluid R3 GM, verkleinert, 12,3 MB, gepackt 11 MB) | `soundfont_render_test.dart`: jedes Instrument klingt und stimmt auf 15 Cent |
| Bühne in Spalten, so groß wie alles ohne Scrollen passt | `stage_columns_test.dart`, Browser in vier Größen |
| „Öffnen mit“ für MusicXML, ChordPro, Guitar Pro, PDF, Text, ZIP | `import_queue_test.dart`; **iOS und Android nur im Code, kein Gerät und kein Android-Bau** |
| Stimmen in den Noten: zuordnen, duplizieren, sortieren, entfernen, aus Datei ergänzen mit Tonartvergleich; der Editor kann jede Stimme | `parts_test.dart`, Browser (`stimmen14.sh`) |

- Gesamtläufe: App 1015 grün, 2 übersprungen; Server 981 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.13 grün; App 0.1.13 gegen die neue Zentrale und neue App gegen Zentrale 0.1.13 grün.
- Live: Daten unverändert, Web-App bytegleich. Sicherung davor: `/var/backups/umzug/2026-12-29/ssc-0.1.14/daten.tgz` und `docker-compose.yml.bak-2026-12-29-0.1.14`. Image 195 statt 172 MB.
- **Knacken beim Abspielen:** im berechneten Klang gab es keine Sprünge, die Ursache ist nicht bewiesen. Geändert: volle Abtastrate statt 32 kHz, echte Klänge, weiches Ende beim Stoppen. Der Puffer blieb gleich, weil das Metronom sonst ungleichmäßig würde. Ob es weg ist, zeigt nur das iPhone (L6).
- **Grenzen:** Zeigt die führende Bühne alles auf einmal, folgen kleinere Geräte nicht innerhalb des Songs, nur beim Songwechsel. Eigene Striche können mit „Schlüssel nach Tonlage“ versetzt stehen.
- Fallen: Ein Datenstrom ohne Zuhörer steht in Riverpod 3 still, `ref.read(x.future)` wartet dann ewig: direkt aus der Datenbank lesen oder `firstValue`. Nach dem Schreiben liefert ein schlafender Anbieter zuerst den alten Wert; `firstValue(where: …)` wartet auf den neuen (sonst entstanden doppelte Fassungen).

**0.1.13 veröffentlicht und live (2026-12-29):** App 8670aec und Server auf `main`, keine Migration, kein neuer TestFlight-Build (Build 12 hat die Seite „Organisation“ noch nicht).

- Lebenszeichen je Minute auf den Leitungen der Gäste und schnelleres Nachfragen: Cloudflare trennte stille Leitungen, einmal kam ein Umblättern erst nach 8 Sekunden an.
- „Personen und Rollen“ heißt „Organisation“, Admins ändern dort den Namen.
- Geprüft: App 987, Server 981 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.12 grün; Seite „Organisation“ im Browser (`gastorg.sh`).
- Öffentlich gemessen (`oeffentlich.sh`, rund 18 Minuten, legt ein Wegwerfkonto an und räumt auf):

```
nach 0 s Stille: 44 ms Leitungen bisher 1
nach 100 s Stille: 94 ms Leitungen bisher 1
nach 125 s Stille: 88 ms Leitungen bisher 1
nach 181 s Stille: 94 ms Leitungen bisher 1
nach 184 s Stille: 72 ms Leitungen bisher 1
nach 240 s Stille: 118 ms Leitungen bisher 1
Ende nach 150 s Stille: 77 ms
```
- Live: Daten unverändert, Web-App bytegleich. Sicherung davor: `/var/backups/umzug/2026-12-29/ssc-0.1.13/daten.tgz` und `docker-compose.yml.bak-2026-12-29-0.1.13`. Vor einem Neustart nachsehen, ob gerade Gäste mitsingen (`guest_sets`, `stage_sessions`).

**0.1.12 veröffentlicht und live (2026-12-28):** [Mitsingen für Gäste](PARTY-MODUS.md) (Party-Modus), App f2b11ca und Server auf `main`, TestFlight-Build 12 angenommen.

| Thema | Geprüft |
|---|---|
| Freigabe einer Setliste für Gäste ohne Konto, Schalter in drei Stufen, jedes Ende wirkt sofort | `guest_sets_test.dart` (Rechte von außen, alle Arten von Ende, auch auf offenen Seiten), `interfaces_test.dart` |
| App: freigeben, steuern, auch wenn die Verbindung erst später kommt | `guest_release_test.dart` gegen eine echte Zentrale, `guests_screen_test.dart` (alle Größen, hell und dunkel) |
| Handy als Gast im Browser: folgen, selbst blättern, gekappte Leitung, Akkorde, Ende | `gast.sh` / `b_gast.js`; Schalter in App und Betreiberseite `gastorg.sh` / `b_gastorg.js` |
| 100 Gäste hinter einer Adresse, übliche Anfragegrenzen | `last_gast.dart` (in `server/` kopieren): Umblättern im Mittel 20 ms, auch 200 Gäste gehen; über Caddy und Cloudflare 54 ms, 3000 von 3000 Meldungen angekommen |
| Öffentlich über Cloudflare mit Liedern von 3 Minuten | nach der Stille kommt das nächste Lied in rund 0,1 s, auch genau beim Neuverbinden |

- Gesamtläufe: App 987 grün, 2 übersprungen; Server 980 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.11 grün (`merge-lauf.sh 0.1.12 v0112`); App 0.1.11 gegen die neue Zentrale und neue App gegen Zentrale 0.1.11 grün.
- Server-Migration `1801200000_guest_sets`, Schema der App unverändert (10).
- Live: Daten unverändert, Web-App bytegleich. „Mitsingen für Gäste“ ist dort **an**. Datenschutzerklärung seit dem 2026-12-28 auf dem Stand 0.1.12 (private Bibliothek und Gäste), rechtlich nicht geprüft. Sicherung davor: `/var/backups/umzug/2026-12-28/ssc-0.1.12/daten.tgz` und `docker-compose.yml.bak-2026-12-28-0.1.12`.
- **Nicht geprüft:** echte iPhones, vor allem ob der Bildschirm beim Gast an bleibt: Teil K der [Prüfliste](PRUEFLISTE.md). Teil J behandelt Thomas als angenommen, geprüft ist er nicht.
- Nebenbei behoben: Die Gruppe einer privaten Bibliothek ließ sich je nach Start von der eigenen Person löschen, weil PocketBase die Hook-Dateien ohne feste Reihenfolge lädt. Ein Hook, der die Kette beendet, muss alle Prüfungen selbst aufrufen.
- Fallen: Riverpod liefert nach einer Pause zuerst den alten Wert; was an andere geht, direkt aus der Datenbank lesen. Playwrights `setOffline` trennt offene Leitungen nicht, dafür gibt es den Zwischenstecker in `b_gast.js`. `build-all.sh` braucht `SERVER_VERSION=…`, sonst heißt das Paket „dev“.

**0.1.11 veröffentlicht und live (2026-12-28):** App f36b343 und Server auf `main`, TestFlight-Build 11 angenommen. Nur die App ist geändert, keine Migration.

- Ein eigener Song bleibt beim Weitergeben immer bei der Person (`giveSong`), auch ohne private Bibliothek; `shareSong` verschiebt weiter und dient nur noch dem Abgleich und Tests.
- „Eigene Kopien erlauben“ gilt jederzeit, die Leitung darf immer. Kopien sind gebündelt (`takeCopy`), auch für mehrere Songs auf einmal.
- Geprüft: App 976 grün, 2 übersprungen; Server 970 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.10 grün; zu zweit im Browser (`b_kopien.js`). Nicht geprüft: iPhone.
- Live: Daten unverändert, Web-App bytegleich. Sicherung davor: `/var/backups/umzug/2026-12-28/ssc-0.1.11/daten.tgz` und `docker-compose.yml.bak-2026-12-28-0.1.11`.
- Falle: Ob etwas erlaubt ist, bei einer Aktion direkt in der Datenbank fragen, nicht über Datenströme; die können gerade leer sein.
- Idee, nicht freigegeben: auf der Seite „Organisation“ immer anzeigen, was für private Bibliotheken gilt.

**0.1.10 veröffentlicht und live (2026-12-28):** App b3d90dc und Server auf `main`, TestFlight-Build 10 angenommen.

| Thema | Geprüft |
|---|---|
| Private Bibliothek: eigene Songs, Dateien, Fassungen, Setlisten, Anmerkungen auf allen eigenen Geräten ([Konzept](MEINE-BIBLIOTHEK.md)) | `private_library_test.dart` mit zwei Geräten: offline, Konflikt, 30-Tage-Frist, Löschen, Zentrale entfernen, Konto löschen, nie ein Verlust; Browser mit zwei Geräten (`bib.sh`) |
| Schalter dafür: aus, an, Organisationen entscheiden; sofort löschen nur durch den Betreiber | `private_libraries_test.dart` am Server, Betreiber- und Einrichtungsseite im Browser |
| Eigener Song und Ausgabe in der Gruppe: ein Eintrag, zusammen gepflegt, Änderungen anderer mit „Übernehmen“ | `editions_test.dart` (drei Personen, vier Geräte), `editions_screen_test.dart`, Browser |
| Je Gruppe: Kopien beim Verlassen, Hinweis „Darfst du das teilen?“ | `group_rules_test.dart`, `group_rules_sync_test.dart` |
| Setlisten nachträglich geben, Warnung bei gleichen Songs, Kopien beim Verlassen | wie bisher; Verlassen im Browser (`b_verlassen.js`) |
| Anmeldung: Fehler mit Kennung statt stillem Abbruch | `connect_screen_test.dart`; **der Beweis fehlt bis zum Test am iPhone** |

- Gesamtläufe: App 973 grün, 2 übersprungen. Server 970 grün mit Paket und Image, Update mit Daten von 0.1.0 bis 0.1.9 grün (`merge-lauf.sh 0.1.10 v0110`). App 0.1.9 gegen die neue Zentrale: 81 grün. Neue App gegen Zentrale 0.1.9: nur die Tests der neuen Funktionen scheitern, sie brauchen die neue Zentrale.
- Datenbank der App: Schema 10 (altes Schema 9 in `test/support/schema_v9.sql`). Server-Migration `1801100000_private_libraries`.
- Live: Daten unverändert, Web-App bytegleich mit dem getesteten Bau, zum ersten Mal mit dem Image aus ghcr.io. Private Bibliotheken sind dort seit dem 2026-12-28 **an** (jede Person mit Konto, 1 GB); `/operator` ist aus dem Internet nutzbar, Caddy lässt dafür nur die Anmeldung durch. Sicherung davor: `/var/backups/umzug/2026-12-28/ssc-0.1.10/daten.tgz`, die eigene der Zentrale und `docker-compose.yml.bak-2026-12-28-0.1.10`.
- **Bevor andere Personen auf ssc.t-velope.cc dazukommen,** die Datenschutzerklärung ergänzen: [Entwurf](entwuerfe/datenschutz-0.1.10.md).
- **Zur Anmeldung:** Laut Protokoll scheiterten auch Anmeldungen über die Adresse, der Einladungslink ist nicht die Ursache; wahrscheinlich waren es zwei Geräte, und auf einem klappte es nie. Verdacht, nicht bewiesen: Schlüsselbund.
- **Grenzen:** Ausgaben teilen Text und Angaben zum Song, nicht die Dateien: Ein neues Notenblatt muss man beiden geben. Setlisten mit Songs einer anderen Zentrale bleiben auf dem Gerät. Umziehen auf eine andere Zentrale heißt: dort ausschalten, hier einschalten.
- **Offen:** Bündeln gleicher Songs, die nicht voneinander stammen (zwei Gruppen, mehrere Zentralen); Zusammenlegen (Teil 4); WebDAV; Meldestelle.
- Fallen: Ein Datenstrom, der in Riverpod auf einen zweiten wartet, startet beim Eintreffen neu und lässt Widget-Tests hängen; Umrechnungen gehören in die Abfrage. `l10n.py` überschreibt vorhandene Schlüssel ohne Warnung: vorher `git diff` auf entfernte Zeilen. Die Einrichtungsseite setzt die Stufe der privaten Bibliotheken selbst.

**0.1.9 veröffentlicht und live (2026-12-27):** Mitsingen und Stimmumfang, App ca9923d und Server auf `main`, TestFlight-Build 9.

| Thema | Geprüft |
|---|---|
| Ein Hörer fürs Mikrofon (`pitch_listener.dart`) für Mitsingen, Stimmgerät, Intonation, Einsingen; fängt Oktavsprünge ab | `pcm_test.dart`, `sing_along_test.dart` |
| Mitsingen im Tempo und Ton für Ton, Ergebnis mit Takten, Sitzung im Verlauf | dieselben; im Browser mit erzeugter Stimme (Vibrato, Rauschen, Oktave tiefer): 32 von 35 bei drei absichtlich falschen Tönen, die Takte stimmten; Ton für Ton 35 von 35 (`b_singen19.js`) |
| Verzögerung des Mikrofons findet die App selbst | `sing_along_test.dart` |
| Stimmumfang mit Verlauf, Hinweis am Song mit Vorschlag zum Umstellen | dieselben |

- Gesamtläufe: App 926 grün, 2 übersprungen. Server 961 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.8 grün (`merge-lauf.sh 0.1.9 v019`).
- Live: Daten unverändert, Web-App bytegleich mit dem getesteten Bau. Sicherung davor: `/var/backups/umzug/2026-12-27/ssc-0.1.9/daten.tgz`, die eigene der Zentrale und `docker-compose.yml.bak-2026-12-27-0.1.9`.
- Vorlage war `wip/lokal-stand-juni-2026`, nichts davon zusammengeführt. Keine Änderung an Datenbank, Abgleich oder Server.
- **Nicht geprüft:** echte Stimmen und das iPhone. Ob die Erkennung im Alltag gut genug ist, zeigt erst Teil H der [Prüfliste](PRUEFLISTE.md).
- Falle: Der Spieler meldet nach dem letzten Ton Position 0; wer ihm die Uhr überlässt, springt an den Anfang zurück.

**0.1.8 veröffentlicht und live (2026-12-27):** App 2e23cca und Server auf `main`, TestFlight-Build 8 angenommen.

| Thema | Geprüft |
|---|---|
| Bühne: Wischen, zwei Finger, Rollen bei laufendem Text, kein Fenster vor dem Song | `stage_gestures_test.dart`, Browser mit Fingergesten auf Text, Noten und PDF (`b_buehne18.js`) |
| Größe und Weiß auf Schwarz oder Schwarz auf Weiß unter Einstellungen → „Bühne“ | dieselben |
| Bildschirm bleibt nach dem Songwechsel an (vorher ein Fehler) | `stage_gestures_test.dart` (Vollbild); Bildschirmsperre selbst nur am Gerät prüfbar |
| Neues Symbol überall, „SongSet“ unter dem Symbol, „SongSet Central“ auf Home; Zeichen für Tonart und Kapo | Browser; Nachzeichnung weicht 0,06 % vom Bild ab |
| Songzeilen brechen zwischen Wörtern um | `chord_words_test.dart` |
| Leise Töne bei Rauschen: 100 statt rund 30 % erkannt | `pcm_test.dart` |

- Gesamtläufe: App 905 grün, 2 übersprungen. Server 961 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.7 grün (`merge-lauf.sh 0.1.8 v018`).
- Live: Daten unverändert, Web-App bytegleich mit dem getesteten Bau. Sicherung davor: `/var/backups/umzug/2026-12-27/ssc-0.1.8/daten.tgz`, die eigene der Zentrale und `docker-compose.yml.bak-2026-12-27-0.1.8`.
- Das Image in ghcr.io ist weiter privat (geprüft am 2026-12-27, abends dann öffentlich gestellt), live läuft das lokal aus dem Release gebaute.
- Symbol neu erzeugen: `/root/arbeit-ssc-neutral/icon-werk` (`trace.js`, `bild.js`), dann `flutter_launcher_icons` und `flutter_native_splash`.

**0.1.7 veröffentlicht und live (2026-12-26):** App a1f028e und Server auf `main`.

| Thema | Geprüft |
|---|---|
| Fassung je Song in der Setliste, bearbeitbar wie in der Bibliothek, Weg hin und zurück | `set_versions_test.dart`, `versions_sync_test.dart` gegen echte Zentrale, Browser zu zweit (`b_set17.js`) |
| Kapo als Vorgabe der Fassung, eigene Abweichung | dieselben, als Mitglied und als Planer |
| Rechte auf Setlisten-Fassungen | `versions_test.dart` in sieben Rollen |
| Konflikt nach dem Löschen einer Fassung, die in einer Setliste stand | behoben, im Abgleich-Test |
| Aufräumen nicht mehr genutzter Fassungen nach 30 Tagen | `trash_test.dart` |

- Gesamtläufe: App 893 grün, 2 übersprungen. Server 961 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.6 grün (`merge-lauf.sh 0.1.7 v017`).
- Datenbank der App: Schema 9 (altes Schema 8 in `test/support/schema_v8.sql`). Server-Migration `1801000000_set_versions`.
- **Nicht geprüft:** echtes iPhone; neue App gegen eine Zentrale 0.1.6.
- App aus Build 6 gegen 0.1.7: 80 Abgleich-Tests grün. Live: Daten unverändert, Web-App bytegleich mit dem getesteten Bau. Sicherung davor: `/var/backups/umzug/2026-12-26/ssc-0.1.7/daten.tgz`, die eigene der Zentrale und `docker-compose.yml.bak-2026-12-26-0.1.7`.

**0.1.6 veröffentlicht und live (2026-12-26):** App b264715 und Server auf `main`.

| Thema | Geprüft |
|---|---|
| Tonart und Schritte zusammen, beide änderbar; „Als Fassung speichern“ | `key_capo_test.dart`, Browser (`b_k16.js`) |
| Kapo bei Text und Akkorden, Bühne, Liederheft | dieselben; Liederheft nur Code, nicht als PDF angesehen |
| Falsche Tonart in der Notenansicht nach erneutem Öffnen | behoben, eigener Test |
| Songliste nach Titel oder Interpret, Trennlinien, Sprung | `song_letters_test.dart` mit 401 Songs, auch 320 Pixel und doppelte Schrift; Browser |
| Einladung mit Ablauf und Höchstzahl, „Konto im Browser verwalten“ | `servers_test.dart` gegen echte Zentrale, Browser |

- Gesamtläufe: App 881 grün, 2 übersprungen. Server 950 grün mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.5 grün (`merge-lauf.sh 0.1.6 v016`).
- Über Kreuz: App aus Build 5 gegen die neue Zentrale 80 grün. Neue App gegen 0.1.5: 79 grün, einer erwartbar rot, weil 0.1.5 Ablauf und Höchstzahl übergeht; die App fragt dort nicht danach.
- Keine Änderung an der Datenbank der App (Schema 8) und keine neuen Migrationen.
- **Nicht geprüft:** echtes iPhone mit diesem Stand.
- Live geprüft: Daten unverändert, Web-App bytegleich mit dem getesteten Bau, `/account` und `/operator` erreichbar. Sicherung davor: `/var/backups/umzug/2026-12-26/ssc-0.1.6/daten.tgz`, die eigene der Zentrale und `docker-compose.yml.bak-2026-12-26-0.1.6`. Das Image in ghcr.io ist weiter privat, live läuft das lokal aus dem Release gebaute.
- Offen bei Thomas: Build 6 auf dem iPhone, F1 bis F3 und der übrige Rundgang in der [Prüfliste](PRUEFLISTE.md), die [Prüfliste für den Server](PRUEFLISTE-SERVER.md), ghcr-Image auf „Public“.
- Später als eigenes Thema: Live-Rückmeldung beim Singen und Stimmumfang.

| Etappe | Stand | Beleg |
|---|---|---|
| E0 Übernahme setDING-Server | fertig | 737 Tests grün, 2 übersprungen (Aktualisierung von einer Vorversion, braucht alte Pakete) – `docs/belege/e0-server.txt` |
| E1 MusicXML, 10 MB, Umbenennung | fertig | `server/test/scores_test.dart`: .musicxml, .xml, .mxl byte-gleich, 10 MB, SVG/XML/ZIP ohne Noten abgelehnt |
| E2 Freigaben, Fassungen, Konfliktschutz | fertig, P1 bestanden | 823 Tests grün – `docs/belege/e2-server.txt`; `shares_test`, `versions_test` (jede Rolle × jede Einstellung), `set_conflicts_test`, `access_fields_test` |
| E3 App webfähig | fertig | Web-Bau grün; `.mxl`-Import und Noten im Browser: `docs/belege/e3-noten-im-browser.png` |
| E4 Original, Fassungen, Migration | fertig | `test/song_versions_test.dart` (alte Datenbank v3, Wechsel ohne Verlust, byte-gleich), Download im Browser byte-gleich; App-Gesamtlauf grün |
| E5 Verbinden, Einladen, mehrere Zentralen | fertig | `test/sync/servers_test.dart` (zwei Zentralen gleichzeitig, Ausfall, Entfernen, Zentrale aus Sicherung der anderen); Browserlauf mit zwei Konten: `docs/belege/e5-*.png` |
| E6 Stücke empfangen, Entzug, Austritt | fertig | `test/sync/songs_sync_test.dart` „receiving“ |
| E7 Stücke einstellen, ändern, Konflikt | fertig | `test/sync/songs_sync_test.dart` „adding and changing“; `e7-2.png` |
| E8 Fassungen abgleichen | fertig | `test/sync/versions_sync_test.dart`; Konflikt im Browser `e8-4.png` |
| E9 Setlisten abgleichen | fertig | `test/sync/versions_sync_test.dart` „sets“, `server/test/set_conflicts_test.dart` |
| E10 Meine Stimme | fertig | `test/voice_match_test.dart`: 59 Fälle, kein still falscher Treffer; `e10-2.png` |
| E11 Installation | fertig | `server/test/setup_test.dart`, `bundle_test`, `image_test` (Compose-Datei unverändert, Sicherung und Wiederherstellung im Container); frische Linux-Installation, Wiederherstellung und Update in Debian 13 mit systemd: ein Befehl, 4,5 s; Windows-Skript unter PowerShell auf Linux, Mac-Skript unter Bash auf Linux; Einrichtungsseite im Browser `e11-*.png`, QR-Code zurückgelesen |
| E12 Gesamtprüfung | fertig | Zwei-Personen-Ablauf im Browser gegen das frisch gebaute Docker-Image mit unveränderter Compose-Datei; Setlisten-Konflikt `e9-9.png`, Entzug `e6-12.png`, Verlauf `e8-verlauf.png`; Echtzeit nach Entzug `server/test/realtime_test.dart` |

**Gesamtläufe am Ende:** Server 836 grün, 2 übersprungen (Update von einer veröffentlichten Vorversion, gibt es noch nicht). App 646 grün. Beide Analysen ohne Meldungen. Zufallstest (2 Geräte, zufällige Änderungen offline und online) mit 45 Startwerten grün.

In E12 gefunden und behoben: Ein Mitglied konnte Inhalt in eine endgültig gelöschte Fassung schreiben; Schriften kamen zur Laufzeit von Google; ausgewählte Chips und Reiter waren dunkel auf dunkel; Auswahlknöpfe brachen bei großer Schrift im Wort um.

**Nicht geprüft:** echte iPhones, Android-Geräte, Windows- und Mac-Rechner; automatisches https mit echter Domain; ARM-Paket auf echtem Gerät.

- App: `main`, Repo öffentlich, Lizenz MIT mit Commons Clause. Worktree `/opt/songsetcentral-zentrale` (losgelöst auf `origin/main`); neue Arbeit auf einem neuen Zweig
- Server: `main`, Repo öffentlich, Version 0.1.17 veröffentlicht (2027-01-01). Image baut `.github/workflows/image.yml` beim Veröffentlichen
- Zweig `feature/rechtslinks` in **beiden** Repos (2026-12-25, inzwischen in `main`, für 0.1.1): Links auf Impressum und Datenschutz über `SSC_IMPRINT_URL` und `SSC_PRIVACY_URL`, sichtbar bei Anmeldung, unter Profil, auf Einrichtungs-, Einladungs- und Passwortseite. Gesamtläufe: App 658 grün, Server 839 grün und 2 übersprungen; im Browser bei Desktop- und Handybreite geprüft (`b_recht.js`, `b_recht2.js`)
- Geprüft für 0.1.1: Server 839 grün; Aktualisierung von 0.1.0 mit Daten als Paket und als Image grün (`upgrade_test`, die zwei sonst übersprungenen Tests; Umgebungsvariablen `SSC_TEST_PREVIOUS_BUNDLE`, `SSC_TEST_BUNDLE`, `SSC_TEST_PREVIOUS_IMAGE`, `SSC_TEST_IMAGE`); alle Seiten im Browser mit `design.sh` ohne Fehler; App-Code seit dem Lauf mit 681 Tests unverändert
- Zuvor geprüft (0.1.0): App 653 Tests grün, Server 836 grün und 2 übersprungen, Zwei-Personen-Ablauf und PDF-Ansicht im Browser gegen das fertige Image
- Live: https://ssc.t-velope.cc (Zentrale mit Web-App, Version 0.1.17, Impressum und Datenschutz verlinkt), Compose in `/opt/ssc-zentrale`, Daten in `/var/lib/ssc-zentrale`. Aktualisieren: Image der neuen Version in der Compose-Datei eintragen, `docker compose up -d`; vorher sichert die Zentrale selbst. Das Image in ghcr.io ist seit dem 2026-12-27 **öffentlich**: `docker compose pull && docker compose up -d` genügt. Geprüft auf dem VPS ohne Anmeldedaten: 0.1.0 bis 0.1.9 und `latest` sind abrufbar, 0.1.9 ließ sich laden. Live läuft seit 0.1.10 das veröffentlichte Image. Bricht das Laden über IPv6 ab, hilft der Umweg in SERVER.md
- Voller Serverlauf: `/root/arbeit-ssc-neutral/skripte/volltest.sh <name>` (`zip` ist seit 31.12. installiert)
- Vor dem Merge geprüft: App 4eb4b96 mit 646 Tests grün; Server seit dem Gesamtlauf nur Dokumente geändert, nicht erneut gelaufen
- Umgebung: `. /opt/toolchains/env.sh`
- Testserver: `/root/arbeit-ssc-neutral/skripte/testzentrale.sh <port> <name>` (nur 127.0.0.1), beenden mit `… <port> <name> stop`
- Browser: `/root/arbeit-ssc-neutral/skripte/browser.sh <skript.js>` (läuft als `nobody`), Helfer `lib_b.js`; ganzer Ablauf mit frischer Zentrale: `e2e.sh b_e5.js`

**Nächster Schritt:** Thomas prüft Build 13 am iPhone und iPad, Teil L der [Prüfliste](PRUEFLISTE.md) zuerst, dann der übrige Rundgang und die [Prüfliste für den Server](PRUEFLISTE-SERVER.md). Das Image in ghcr.io ist seit dem 2026-12-27 öffentlich.

Geprüft für `main` am 2026-12-26: Server 950 Tests grün, keiner übersprungen, mit Paket und Image; Update mit Daten von 0.1.0 bis 0.1.5 grün;
App 869 grün, 2 übersprungen. 

**Zweig `server-ausbau` zusammengeführt (2026-12-26, noch nicht veröffentlicht):** 22 Themen am Server (Betreiberseite, Kontoseite, zweite
verschlüsselte Sicherung, Rückkehr, Umzug, Protokoll …), beschrieben in [`SERVERLAUF.md`](SERVERLAUF.md). Paket entfernt erst ungenutzte
Teile der Web-App, dann entstehen die `.gz`. Lauf für Paket, Image, alle Tests und Updates von jeder Version:
`/root/arbeit-ssc-neutral/skripte/merge-lauf.sh <version> <name>` (vorher `app-voll.sh`, es nimmt dessen Web-App).
Vor dem Veröffentlichen: Entscheidungen B bis E in [`PRUEFLISTE-SERVER.md`](PRUEFLISTE-SERVER.md) und die dort genannten Zusätze zur Datenschutzerklärung.

**Xcode Cloud (2026-12-26):** Zwei Ursachen behoben: `cmake` fehlte (für `flutter_soloud`), und Apple verlangte wegen des ungenutzten Pakets
`add_2_calendar` eine Begründung für den Kalenderzugriff. Außerdem sind Kamera, Mikrofon, Mitteilungen und Bluetooth im Podfile eingeschaltet;
ohne das hätte iOS jede Anfrage abgelehnt. Ablehnungen von Apple stehen unter `asc builds uploads list --app 6777057339`.

**Alter Zweig `wip/lokal-stand-juni-2026` (App):** hat ausgedient. Live-Rückmeldung und Stimmumfang sind seit dem 2026-12-27 neu gebaut; gelöscht ist er nicht.
Alle anderen alten Zweige sind in `main` enthalten.

**Danach, der Reihe nach:**

1. „Passwort vergessen“ auf der Live-Zentrale mit dem eigenen Konto testen. Der Versand ist eingerichtet (eigenes Postfach, Port 465), aber es ging noch keine E-Mail hinaus.
2. Erledigt am 2026-12-26: Datenschutzerklärung auf dem Stand 0.1.5 (de/en) veröffentlicht.

Erledigt am 2026-12-25: Datenschutzerklärung (de/en) freigegeben und veröffentlicht, feste Adresse https://t-velope.cc/songsetcentral/privacy/ (leitet nach Browsersprache weiter; Quelle im Homepage-Repo `src/pages/[lang]/songsetcentral/privacy.astro`); 0.1.1 veröffentlicht und live.

**Logo und Designdetails (2026-12-25 abends, 0.1.2 veröffentlicht und live):** Logo von Thomas als App-Symbol, Startbild, Browser-Symbol und in der App; Einrichtungs-, Einladungs- und Passwortseite im neuen Design (`server/pb_hooks/lib/page.js`, `setup/setup.css`); Wochendiagramm, Textgröße im Reader, „Öffnen“-Knöpfe. App 681 und Server 839 Tests grün, Browserlauf `design.sh` ohne Fehler; Aktualisierung von 0.1.1 mit Daten als Paket und Image grün. Zum Bauen erst das Tag lokal setzen, sonst heißen die Pakete „dev“.

**Langer Lauf (2026-12-25 abends, 0.1.3 veröffentlicht und live):** alle 14 Themen fertig.

| Nr. | Thema | Geprüft |
|---|---|---|
| 1 | „Konto löschen“, auch als einziger Admin | `test/sync/delete_account_test.dart`, `delete_account_screen_test.dart`, Browser mit zwei Personen (`b_t1.js`) |
| 2 | Zurück durch Wischen (iPhone), Rückfrage bei ungespeicherten Eingaben | `swipe_back_test.dart` auf 17 Seiten; **nicht auf einem echten Gerät** |
| 3 | Setlisten anpinnen und archivieren | Server als Mitglied, Fremder und Gast; Abgleich auch gegen Zentrale 0.1.2; Browser (`b_t3.js`) |
| 4 | Pausen und Ansagen | Abgleich, Laufzeit, Bühne; Browser (`b_t4.js`) |
| 5 | Zieltempo je Übeliste-Eintrag | `studio_design_test.dart` |
| 6 | Mehrere Dateien importieren | `import_queue_test.dart`, Browser (`b_t7.js`) |
| 7 | PDF als Reiter | `song_pdf_tab_test.dart`, Browser (`b_t7.js`) |
| 8 | Installation de/en | `install_language_test.dart`; Debian 13 mit systemd: 0.1.2 installiert, auf 0.1.3 aktualisiert, gesichert, zurückgespielt; `zentrale.ps1` unter PowerShell auf Linux; Mac-Datei unter Bash |
| 9 | Chinesisch, Japanisch, Koreanisch im Browser | Browser (`b_t10.js`): nur gebrauchte Teile geladen, keine fremden Server |
| 10 | Echtzeit | `test/sync/live_test.dart`, `live_line_test.dart`, auch unter Last; Browser: rund 4 s bis zum anderen Gerät. Live hält Cloudflare die Leitung etwa 2 Minuten, dann öffnet die App sie neu |
| 11 | Drei App-Symbole mit Startbild | `docs/entwuerfe/symbol` im App-Repo, nichts eingebaut |
| 12 | App-Store-Texte und Bilder de/en | `docs/entwuerfe/appstore` im App-Repo, Längen geprüft |
| 13 | GitHub Actions auf Node 24 | Image-Bau für 0.1.3 ohne Warnung |
| 14 | Stift-Anmerkungen, nur auf dem Gerät | `ink_test.dart`, Browser (`b_t14.js`); **Apple Pencil nicht geprüft** |

- Gesamtläufe: App 737 grün, Server 844 grün; die 2 übersprungenen (Update) einzeln grün für 0.1.1 → 0.1.3 und 0.1.2 → 0.1.3, als Paket und Image. `design.sh` ohne Fehler.
- Ein Zwischenstand lag kurz mit einem roten Test auf `main` (ungeduldiger Echtzeit-Test, Produktcode in Ordnung); der nächste Stand hat ihn behoben. Seitdem pusht `push-gruen.sh` nur Stände, die `app-voll.sh` vollständig grün gesehen hat.
- Neue Helfer in `/root/arbeit-ssc-neutral/skripte`: `app-voll.sh <name>` (Web-Bau, Analyse, alle Tests im eigenen Worktree), `push-gruen.sh`, `ft.sh` (gezielte Tests, knappe Ausgabe), `mont.sh` (Bilder nebeneinander), `b_store.js` (Store-Bilder).
- Neuere Datenbank: App-Schema 6, Server-Migration `1800400000_archived_sets`.

**Zweiter langer Lauf (2026-12-25 nachts, 0.1.4 veröffentlicht und live):** alle 21 Themen fertig. Was nur ein Mensch prüfen kann, steht in der [Prüfliste](PRUEFLISTE.md).

| Nr. | Thema | Geprüft |
|---|---|---|
| 1–3 | Akkorde als eigene Ebene, Ebenen und fertige Ansichten, „So lese ich“ | `song_score_layers_test.dart`, Browser (`b_a1.js`) |
| 4–5 | Gitarrenansicht, Text und Akkorde an den Noten | `song_score_layers_test.dart`, `studio_design_test.dart`, Browser |
| 6 | Text und Noten als ein Song: Paare, Silben, „Bitte ansehen“, Trennen | `song_merge_test.dart`, `song_join_test.dart`, Messung in [ZUSAMMENFUEHREN.md](ZUSAMMENFUEHREN.md), Browser (`b_a1.js`, `b_a2.js`) |
| 7, 16 | Bühne mit Noten und PDF, Tipp, Pedal, halbe Seiten | `stage_pages_test.dart`, Browser (`b_a5.js`); **echtes Pedal nicht geprüft** |
| 8, 15 | Ansicht drucken, Ablaufplan de/en in jeder Schrift | `pdf_texts_test.dart`, PDF angesehen |
| 9–10 | Termine, Proben, Umfragen | `calendar_test.dart` (Leitung, Planer, Mitglied, Fremder, andere Gruppe, Gast), `sync/calendar_sync_test.dart`, auch gegen Zentrale 0.1.3; Browser mit zwei Personen (`b_a4.js`, nur ein Termin) |
| 11–12 | Setlisten duplizieren, Vorlage, Termin; Papierkorb | Tests, Browser (`b_a4.js`, `b_a5.js`) |
| 13 | Stift-Anmerkungen zwischen eigenen Geräten | `sync/calendar_sync_test.dart`; **Apple Pencil nicht geprüft** |
| 14 | Silben unter engen Noten | Browser bei 390 Pixeln |
| 17–18 | Doppelte Dateien, Filter, Mehrfachauswahl | `duplicates_test.dart`, `import_queue_test.dart`, Browser (`b_a5.js`) |
| 19 | 1000 Songs, 100 Setlisten | `large_library_test.dart` (gibt die Zeiten aus) |
| 20–21 | Bedienbarkeit, Hilfe | `studio_design_test.dart` auf jeder Seite; **VoiceOver nicht geprüft** |

- Gesamtläufe: App 804 grün (8c3dc23), Server 869 grün; je 2 übersprungen. Die beiden Update-Tests einzeln grün für 0.1.2 → 0.1.4 und 0.1.3 → 0.1.4, als Paket und Image. `design.sh b_design14.js` ohne Fehler.
- Datenbank der App: Schema 7. `db_upgrade_test.dart` aktualisiert eine Datenbank der Vorversion mit Inhalt in jeder Tabelle und vergleicht jede Spalte. Bei der nächsten Schemaänderung das alte Schema ebenso ablegen.
- Server-Migration `1800500000_group_calendar`.
- In der Durchsicht gefunden und behoben: Antworten blieben stehen, wenn ein Termin endgültig gelöscht wurde; „Rückgängig“ nahm Striche eines anderen Geräts weg; Symbole in Menüs waren weiß auf weiß; die letzte Notenseite der Bühne schnitt eine Zeile an.
- Sicherung vor dem Update: `/var/backups/umzug/2026-12-25/ssc-0.1.4/daten.tgz`, dazu die eigene der Zentrale (`before_update_…_from_0_1_3.zip`) und `docker-compose.yml.bak-2026-12-25-0.1.4`.
- Neue Helfer: `web-schnell.sh`, `b_a1.js` bis `b_a6.js`, `b_design14.js` (ersetzt `b_design.js`), `design-lang.sh`.

**Dritter langer Lauf (2026-12-26, 0.1.5 veröffentlicht und live):** alle 24 Themen fertig. Was nur ein Mensch prüfen kann, steht in der [Prüfliste](PRUEFLISTE.md).

| Nr. | Thema | Geprüft |
|---|---|---|
| 1–3 | Zusammengeführte Noten, Aufnahmen und Links, Striche für alle | `group_work_test.dart` (Server und App), `sync/group_work_sync_test.dart`, Browser zu zweit (`b_d2.js`; die Fassung „Kombiniert“ zu einem fremden Original nur in Tests) |
| 4–6 | Pinnwand, Besetzung, Probenplan | dieselben Tests, Browser zu zweit (`b_b1.js`, `b_d2.js`) |
| 7–8 | Erinnerungen, Kalender-Datei und Abo-Adresse | Tests; Browser für die Adresse samt Sperren; **Erinnerung auf echtem Gerät nicht geprüft** |
| 9–12 | Strophen, Mitlaufen, Schleife, Übespur, Instrumente | `practice_playback_test.dart`, Browser (`b_b2.js`); **Klang nur gemessen, nicht gehört** |
| 13–15 | Import, Fotos, Liederheft | `text_import_test.dart`, `import_more_test.dart`, Browser (`b_b2.js`), PDF angesehen |
| 16 | Gemeinsam blättern | `sync/stage_live_test.dart`, Browser zu zweit, 50 Personen im Lasttest |
| 17–18 | Pedal und Tasten, Notizen, PDF-Seiten | `stage_extras_test.dart`, Browser (`b_d1.js`, `b_d3.js`); **echtes Pedal nicht geprüft** |
| 19 | Vollsicherung | `full_backup_test.dart` mit Inhalt in jeder Tabelle, Browser: Sicherung auf zweitem Gerät zurückgespielt |
| 20–22 | Zuletzt gespielt, Tastenkürzel und Escape, Beispielsongs | `everyday_test.dart`, Browser (`b_d1.js`, `b_d3.js`) |
| 23 | Startzeit und Akku | `b_zeit.js`: 4 Mbit und langsames Gerät 40 → 17 s, zweiter Aufruf 22 → 4,5 s; Bühne im Stillstand 60 → 0 Bilder je Sekunde |
| 24 | 50 Personen, Sicherheitsdurchsicht | `skripte/last50.dart`: vorher 60 von 100 gleichzeitigen Antworten abgelehnt, jetzt keine; Umblättern im Mittel 25 ms, 95 % unter 60 ms. `interfaces_test.dart` prüft jede Sammlung und jede Adresse von außen |

- Gesamtläufe auf dem veröffentlichten Stand: App 869 grün (51a791c), Server 901 grün (7e308d7); je 2 übersprungen. Update 0.1.3 → 0.1.5 und 0.1.4 → 0.1.5 mit Daten als Paket und Image grün. App 0.1.4 gegen die neue Zentrale (68) und neue App gegen Zentrale 0.1.4 (69) grün. `design.sh b_design14.js`, `b_b1.js`, `b_b2.js`, `b_d2.js` ohne Konsolenfehler.
- Datenbank der App: Schema 8 (altes Schema 7 in `test/support/schema_v7.sql`). Server-Migrationen `1800600000_group_work`, `1800700000_rate_limits`.
- Beim Prüfen gefunden und behoben: Abspielen und Metronom im Browser waren stumm; Striche der Leitung kamen erst nach bis zu einer Minute an; Mitglieder sahen einen Löschknopf, der nichts durfte; ein gedrehtes Foto wurde gequetscht; eigene Aufnahmen gingen verloren, wenn ein Gruppensong zeitweise entzogen wurde.
- Einmal im Browser gesehen und nicht wieder aufgetreten: „Sync failed … SqliteException(1)“ beim Lesen der Songs. Ursache unbekannt; der nächste Abgleich lief normal.
- Sicherung vor dem Update: `/var/backups/umzug/2026-12-26/ssc-0.1.5/daten.tgz`, dazu die eigene der Zentrale und `docker-compose.yml.bak-2026-12-26-0.1.5`.
- Neue Helfer: `b_b1.js`, `b_b2.js`, `b_d1.js` bis `b_d3.js`, `b_zeit.js`, `b_live15.js`, `last50.dart` (nach `server/` kopieren und dort starten), `kreuz.sh` (alte App gegen neue Zentrale und umgekehrt).

**Neues Design (2026-12-25, seit 2026-12-25 in `main`, samt `feature/rechtslinks`):**

- Vorlage von Thomas umgesetzt; Regeln, Abweichungen und Vorschläge: `docs/DESIGN.md` im App-Repo. Kein neues Paket, keine Änderung an Datenbank, Abgleich oder Server
- Geprüft: App 681 Tests grün, Analyse ohne Meldung; 24 davon neu (Navigation, Startseite, Übeliste, jede Seite in sechs Größen, Kontraste). Zwei-Personen-Ablauf und alle Seiten im Browser gegen eine frische Zentrale ohne Fehler: `/root/arbeit-ssc-neutral/skripte/design.sh`. Nicht geprüft: echte Geräte
- Ältere Browserskripte (`b_e5.js`, `b_ende.js` …) passen nicht mehr zur neuen Navigation, `b_design.js` ersetzt sie
- Dabei behoben: Bühnenmodus füllte bei kurzen Stücken die Fläche nicht; Überläufe bei Metronom, Terminen, KI-Einstellungen und leeren Listen
- Unverändert offen, erneut geprüft: Zentrale nicht eingerichtet (0 Benutzer), Image nicht öffentlich, kein Xcode-Cloud-Produkt

**Freigaben (Stand 2026-12-25, alle erteilt):**

| Nr. | Freigabe | Stand |
|---|---|---|
| 1 | TestFlight-Build | vorbereitet; der erste Workflow muss in Xcode angelegt werden |
| 2 | Server-PR 1, App-PR 2 und 3 mergen | erledigt |
| 3 | Server-Repo, Pakete und Docker-Image veröffentlichen | erledigt; das Image in ghcr.io ist seit dem 2026-12-27 öffentlich |
| 4 | Web-App und Zentrale auf dem VPS | läuft, Einrichtung offen |
| 5 | Fehler bei setDING melden | erledigt: setDING/setDING#1958. Die langsamen Zugriffsregeln betrafen nur unser erweitertes Schema, nicht das Original (81 ms bei 100 Personen) |

**Offen (klein):** die Vollsicherung liegt beim Erstellen ganz im Arbeitsspeicher (bei sehr vielen großen Aufnahmen am iPhone beobachten)

Bleibt liegen: Testskripte `/root/arbeit-ssc-neutral/skripte`, fertige Pakete `/root/arbeit-ssc-neutral/pakete`, `zip` in `/root/arbeit-ssc-neutral/werkzeug`, PocketBase in `/root/.cache/songsetcentral`, Testbrowser `/tmp/ssc-browser`. Es laufen keine Testdienste oder Container.
