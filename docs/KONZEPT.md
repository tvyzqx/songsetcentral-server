# Konzept: Songvelope mit eigener Zentrale

Stand 2026-12-25 · Grundlage: Prüfung und Versuche in /root/arbeit-ssc-neutral · [G] = getestet/am Code geprüft, [A] = Annahme

## 1. Ziel
Jede Band, jedes Orchester, jeder Chor, jeder Verein und jede Einzelperson kann Songvelope frei nutzen und
bei Bedarf eine **eigene Zentrale** für ihre Stücke betreiben. Die Zentrale ist in wenigen Minuten installiert.

| Nutzung | Braucht einen Server? |
|---|---|
| Einzelperson, ein Gerät | nein, App läuft wie heute lokal |
| Einzelperson, mehrere Geräte | eigene Zentrale mit einer Person |
| Band, Chor, Orchester | eigene Zentrale mit einer oder mehreren Gruppen |
| Verein, Musikschule | eine Zentrale, viele Gruppen, Personen in mehreren Gruppen |

Eine App für alle: Sie ist nicht an einen Server gebunden, sondern verbindet sich mit der Adresse aus dem Einladungslink.

## 2. Aufbau
- **Zentrale** (neues Repo `songsetcentral-server`): Server-Teil von setDING, Commit 8a9b01b2 (MIT), auf PocketBase.
  Umfang: rund 5.350 Zeilen Hooks, 2.740 Zeilen Migrationen, 15.400 Zeilen Tests [G]. Liefert auch die Web-App aus.
- **App** (Repo Songvelope): ein Code für iOS, Android, Desktop und Web. Oberfläche, Noten, Übungsteil bleiben unsere.
- **Abgleich** in der App: eigener, schlanker Abgleich in `lib/core/sync/`. Schwierige Fälle nach Vorlage setDING.
- Nicht übernommen: Oberfläche, Live-Modus und lokale Datenbank von setDING.

Übernahme-Regel: erster Commit = unveränderte Kopie mit Herkunft und Commit-Nummer. Danach eigene Commits.
`LICENSE`/`THIRD_PARTY_NOTICES.md` mit setDING- und PocketBase-Hinweis bleiben dauerhaft. Name und Logo setDING entfallen.

## 3. Festlegungen
| Thema | Entscheidung |
|---|---|
| Lizenz Zentrale | MIT, später öffentlich |
| Lizenz App | unverändert, Nutzung kostenlos |
| Begriffe | Zentrale (Server) → Organisation → Gruppe → Mitglied. App-Tabelle `workspaces` = Gruppe, Organisation kommt neu dazu |
| Rollen | Admin, Bibliothekar (Stücke), Gruppenleitung, Planer (Setlisten), Mitglied – wie setDING |
| Sichtbarkeit | Beim Einstellen: „alle Gruppen“ oder ausgewählte Gruppen. Vorgabe: die gerade geöffnete Gruppe |
| Registrierung | nur mit Einladung (Vorgabe) |
| MusicXML | Original wird unverändert gespeichert und ist die Hauptfassung, `scoreDoc` ist daraus abgeleitet |
| Dateigröße | 10 MB je Datei, Speicher je Organisation einstellbar, Vorgabe 1 GB |
| Persönliche Stücke | bleiben lokal, bis man sie einer Gruppe gibt |
| Supabase | nur Startcode vorhanden, wird durch PocketBase ersetzt. WebDAV-Sicherung bleibt |
| Fassungen | mehrere je Gruppe und Stück, Bearbeitungsrecht Fest / Nur Leitung / Alle (Abschnitt 4a) |
| Eigene Bearbeitungen | „Meine Stimme“, Vermerke und Ansicht bleiben je Person und ändern nie das gemeinsame Stück |

## 4. Schlüsselpunkt: Freigabe je Gruppe
Heute sieht bei setDING jedes Mitglied der Organisation alle Stücke [G]. Entzieht man eine Freigabe, erfährt das Gerät
davon nichts, weil es den Datensatz nicht mehr sehen darf. Lösung:
- Neue abgeglichene Sammlung `song_shares` (Organisation, Stück, Gruppe oder „alle“, `revision`, `deleted`).
- Mitglieder lesen die Freigaben ihrer Gruppen, **auch gelöschte**. So kommt der Entzug an.
- Stück und Dateien sind lesbar, wenn eine gültige Freigabe für eine eigene Gruppe besteht. Verwalter sehen alles.
- App führt den Merker je Gruppe, lädt neu freigegebene Stücke gezielt nach und löscht ein Stück samt Datei erst,
  wenn keine Freigabe mehr übrig ist.
- Austritt aus einer Gruppe wird genauso behandelt.
**Prüfpunkt P1:** Klappt das nicht sauber mit Tests, Ausweichweg: eigenes schlankes PocketBase-Schema statt setDING-Hooks,
Registrierung/Einladung/Backup werden weiter übernommen. Das darf ohne Rückfrage entschieden werden.

## 4a. Fassungen eines Stücks (Versionen je Gruppe)
**Ist-Stand, am Code geprüft**
- Songvelope hat Versionen, aber nur lokal: Name, Tonart, Tempo, ChordPro-Text (`lib/db/tables/songs.dart:44`).
- **Fehler:** „Aktiv setzen“ überschreibt das Lied mit der Version (`song_repository.dart:216`). Das Original und Änderungen seit dem
  letzten Anlegen gehen verloren, weil der Editor ins Lied schreibt, nicht in die aktive Version.
- Noten (`scoreDoc`) werden beim Anlegen und Aktivieren nicht mitgenommen, obwohl die Spalten existieren.
- Es gibt nur eine aktive Version je Lied, nicht je Gruppe. `versionId` und `keyOverride` in Setlisten sind angelegt, aber ungenutzt.
- setDING hat je Band und Lied genau ein Arrangement (Transposition, Ablauf, Tempo), bearbeitbar nur für Leitung/Planer,
  letzte Änderung gewinnt. Das reicht nicht und wird durch `song_versions` ersetzt; das Schichtenmodell übernehmen wir.

**Schichten (von unten nach oben)**
1. **Stück:** Original (MusicXML/ChordPro), wird durch Fassungen nie verändert
2. **Fassung der Gruppe:** so spielt es diese Gruppe
3. **Setliste:** gewählte Fassung und ggf. „heute in anderer Tonart“
4. **Persönlich:** meine Stimme, Kapo, Transposition fürs Instrument, Vermerke – immer erlaubt, ändert nie die Fassung

**Inhalt einer Fassung:** Name, Tonart/Transposition, Tempo, Taktart und Rhythmus/Stil (z. B. Swing, Halftime), Ablauf der
Passagen (Reihenfolge, Wiederholungen, Auslassungen, bei Noten als Taktbereiche), Hinweise. Optional ein eigener
ChordPro-Text oder eine eigene MusicXML-Datei, wenn Text oder Noten wirklich anders sind. Alles nicht Gesetzte kommt vom Stück.

**Regeln**
- Beliebig viele Fassungen je Gruppe und Stück, eine davon ist **Standard der Gruppe**. Andere Gruppen haben eigene.
  Kopieren in eine andere Gruppe ist möglich.
- Setlisten nutzen den Standard oder eine ausdrücklich gewählte Fassung.
- **Bearbeitungsrecht je Fassung**, änderbar nur durch die Gruppenleitung oder Admins:
  | Einstellung | Wer darf ändern | Typisch |
  |---|---|---|
  | Fest | niemand, auch die Leitung muss erst entsperren | freigegebene Konzertfassung |
  | Nur Leitung | Gruppenleitung, Admins | Orchester, Chor |
  | Alle | jedes Mitglied der Gruppe | Band |
- Vorgabe für neue Fassungen je Gruppe einstellbar. Beim Anlegen der Gruppe vorgeschlagen: Band = Alle, Orchester/Chor/Verein = Nur Leitung.
- Neue Fassungen anlegen, Standard wählen: bei „Alle“ jedes Mitglied, sonst nur die Leitung. Löschen: nur die Leitung, mit Papierkorb.
- Wer nicht ändern darf, kann „Als eigene Fassung kopieren“; die Kopie bleibt privat.
- Der **Server** setzt das durch. Die App blendet nur aus.

**Abgleich**
- Verschiedene Felder gleichzeitig geändert: wird zusammengeführt. Dasselbe Feld oder derselbe Text: Konflikt mit beiden Ständen, nichts geht still verloren.
- Fassung wurde gesperrt, während jemand offline geändert hat: Server lehnt ab, die Änderung bleibt als private Kopie erhalten, mit Meldung.
- Verlauf je Fassung (letzte 20 Stände, wer und wann), Wiederherstellen durch alle mit Bearbeitungsrecht.
- Entzug der Freigabe oder Austritt entfernt auch die Fassungen der Gruppe vom Gerät. Private Kopien enthalten Noten des Stücks nur,
  solange das Stück freigegeben ist.
- Wird die Originaldatei ersetzt, warnt die App bei Fassungen mit Taktbereichen, statt sie falsch anzuwenden.

**Alte Daten:** Vor der Umstellung wird der heutige Liedinhalt als „Original“ gesichert, vorhandene Versionen bleiben als persönliche Fassungen erhalten.
Die Migration in E4 legt auch die Spalte `server_id` (Abschnitt 4b) an, damit nur einmal umgebaut wird.

## 4b. Mehrere Zentralen in einer App
Selten nötig, aber von Anfang an vorgesehen, weil ein Nachrüsten die Datenbank umbauen würde.
- Die mobile App und die Desktop-App können **mehrere Zentralen** hinzufügen (Einladungslink, QR-Code oder Adresse), umbenennen, neu ordnen, entfernen.
- Je Zentrale eigenes Konto, eigene Anmeldung im sicheren Speicher, eigener Abgleichstand, eigene Warteschlange. Ist eine nicht erreichbar,
  laufen die anderen weiter; ihr Inhalt bleibt offline nutzbar.
- Jeder abgeglichene Datensatz trägt lokal die Kennung seiner Zentrale (`server_id`); eindeutig ist (`server_id`, `id`). Dateien liegen getrennt.
- Bibliothek zeigt alles gemeinsam, mit Filter nach Zentrale und Gruppe. Bei nur einer Zentrale ist davon nichts zu sehen.
- Setlisten enthalten nur Stücke derselben Zentrale. Übertragen in eine andere Zentrale ist ausdrücklich „Kopieren“, nie automatisch.
- „Zentrale entfernen“ meldet ab und löscht deren Daten vom Gerät; nicht gesendete Änderungen werden vorher angezeigt.
- Jede Zentrale kann eine andere Version haben: Mindestversion wird je Zentrale geprüft.
- Die Web-App gehört fest zu der Zentrale, die sie ausliefert.

## 5. Einfach installieren
setDING liefert Linux-Pakete und Docker (amd64/arm64), aber bewusst kein Installationsskript und keine Compose-Datei [G]. Wir ergänzen das:
| Weg | Für wen |
|---|---|
| `docker compose up -d` mit fertiger Datei | NAS, VPS, Raspberry Pi, Windows/Mac mit Docker |
| Skript für Linux (ein Befehl) | VPS, Raspberry Pi ohne Docker |
| Paket für Windows und macOS (entpacken, starten) | Verein mit altem PC; PocketBase gibt es dafür [G], Paket ist neu |
Danach führt eine Einrichtungsseite im Browser: Name der Organisation, erstes Konto, erste Gruppe, Einladungslink/QR.
- Schlüssel werden bei der Installation erzeugt, nie mitgeliefert. Die Einrichtungsseite ist nur mit Einmal-Code aus dem Protokoll nutzbar.
- HTTPS: drei Wege in der Anleitung – automatisch über PocketBase mit eigener Domain, vorhandener Proxy, Tunnel. Nur im Heimnetz
  ohne Domain: auf iOS prüfen und ehrlich dokumentieren.
- Backup: täglich automatisch, Wiederherstellung als ein Befehl. Update: neues Paket, vorher automatische Sicherung.
- Anleitung für Menschen ohne Serverkenntnisse, auf Deutsch, Englisch, Spanisch, Französisch und Italienisch.

## 6. Etappen
| Nr. | Inhalt | Fertig, wenn |
|---|---|---|
| E0 | Arbeitsumgebung, Integrationszweig, Übernahme setDING-Server unverändert | alle übernommenen Servertests grün |
| E1 | Server: MusicXML-Typen, 10 MB, SVG-Nebenwirkung behoben, Umbenennung | 3 Formate byte-gleich, Tests grün |
| E2 | Server: Freigabe je Gruppe (P1), Fassungen mit Bearbeitungsrecht und Verlauf, Konfliktschutz Setlisten | Tests: 2 Gruppen, Entzug, Austritt, Wieder-Freigabe, fremde Organisation; jede Rolle gegen jede der drei Einstellungen |
| E3 | App webfähig: Datenbank, Import, Export, Anhänge, Notenansicht | Web-Bau grün, MusicXML-Import und Noten im Browser gezeigt |
| E4 | App lokal: Original-MusicXML aufbewahren, `.mxl` über Inhaltsverzeichnis lesen, Fassungen reparieren (Original bleibt, Noten dabei, Ablauf, Rhythmus), alte Daten migrieren | Original byte-gleich exportierbar; Wechsel zwischen Fassungen verliert nachweislich nichts |
| E5 | App: verbinden, anmelden, einladen (Link/QR), Organisationen und Gruppen | zwei Konten, zwei Gruppen; **zwei Testzentralen gleichzeitig** mit getrennten Daten, eine davon fällt aus, eine wird entfernt |
| E6 | App: Stücke empfangen, offline, Entzug und Austritt | Ablauf mit zwei simulierten Geräten grün |
| E7 | App: Stücke einstellen, Gruppen wählen, ändern, löschen, Konflikt anzeigen | dito, auch offline geändert |
| E8 | App: Fassungen je Gruppe abgleichen, Standard, Bearbeitungsrecht, Verlauf, Konflikt | Band: zwei Mitglieder ändern, beides kommt an. Orchester: Mitglied kann weder in der App noch direkt am Server ändern. Sperre während Offline-Änderung |
| E9 | Setlisten abgleichen, mit Fassung und Tonart je Eintrag, Konflikt anzeigen | gleichzeitige Änderung geht nie still verloren |
| E10 | „Meine Stimme“ je Gruppe auf Basis `skripte/matcher.py`, Trennung Gesang/Instrument | Soll-Liste ohne still falsche Treffer |
| E11 | Installation: Compose, Linux-Skript, Windows/macOS-Paket, Einrichtungsseite, Backup, Anleitung | frische Container-Installation ohne Handarbeit; Windows/macOS ggf. nur Paketbau geprüft |
| E12 | Gesamtprüfung: Sicherheit, Zufallstest Abgleich, Barrierefreiheit, de/en, Doku | Bericht, PR bereit |

**Nutzbar ab E8** für Gruppen, **ab E11** für Fremde.

## 7. Gesammelte Freigabe
Mit dem Absenden des Arbeits-Prompts ist freigegeben:
1. Alle Etappen E0–E12 ohne Rückfrage, inklusive Ausweichweg P1.
2. Neues Repo `/opt/songsetcentral-server` (lokal) und privates GitHub-Repo `tvyzqx/songvelope-server`, falls der vorhandene Zugang das erlaubt.
3. In beiden Repos: Zweige anlegen, committen, eigene Zweige pushen, am Ende **einen** Sammel-PR je Repo öffnen. PR darf größer als 400 Zeilen sein.
4. Neue Pakete, sofern gepflegt und MIT/BSD/Apache: `pocketbase`, Web-Anbindung für drift/sqlite und was dafür zwingend nötig ist. `supabase_flutter` darf entfallen.
5. Datenbank-Migrationen in der App, immer mit Test alter Daten.
6. Testserver, Wegwerf-Container und Browser auf dem VPS: nur 127.0.0.1, mit Speichergrenze, danach entfernen.
7. Kleine Gestaltungs-, Text- und Namensentscheidungen; sie werden in `docs/ENTSCHEIDUNGEN.md` notiert.

**Nicht enthalten**, wird gesammelt am Ende vorgelegt:
- Merge nach `main`, Repo oder Docker-Image öffentlich machen, TestFlight/Store
- Öffentliche Web-App, DNS, Firewall, Änderungen an laufenden Diensten
- Kosten, Beiträge (Issue/PR) bei setDING, Löschen echter Daten

Abgebrochen wird nur bei: fehlendem Zugang ohne Ausweichweg, Gefahr für echte Daten, Lizenzproblem.
Dann wird an unabhängigen Etappen weitergearbeitet und der Punkt am Ende gemeldet.

## 8. Risiken
| Risiko | Umgang |
|---|---|
| PocketBase vor 1.0, eine Person | feste Version mit Prüfsumme, Zugriff in der App hinter einer Schnittstelle |
| setDING jung, wir pflegen allein | Tests mit übernehmen, Sicherheitsmeldungen dort regelmäßig ansehen |
| App und Server verschieden alt | Mindestversion wie bei setDING, Meldung statt Datenverlust |
| Browser löscht Daten | Web gilt als Zugang, nicht als einziger Speicher |
| Noten mit Ablauf nach Taktbereichen schwer darstellbar | zuerst Ablaufliste mit Sprung zur Stelle, umgebaute Notenansicht nur, wenn sie zuverlässig ist |
| Notenrechte | Hinweis bei Einrichtung: Betreiber ist für Rechte an den Noten verantwortlich; nichts ohne Anmeldung sichtbar |
| Kein echtes iOS-Gerät auf dem VPS | Gerätetest durch Thomas am Ende, mit kurzer Checkliste |
