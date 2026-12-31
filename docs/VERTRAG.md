# Vertrag: Was an der Zentrale feststeht

Stand 2026-12-31 · Gegenstück für die App: [VERTRAG.md im Repo Songvelope](https://github.com/tvyzqx/Songvelope/blob/main/docs/VERTRAG.md)

Diese Zusagen sind Vorgaben von Thomas. Sie gelten für jede Weiterentwicklung, egal wer oder was sie schreibt.

1. **Nicht ändern ohne ausdrückliche Zustimmung von Thomas im laufenden Auftrag.** Eine allgemeine Freigabe („mach weiter“) reicht nicht.
2. Widerspricht ein neuer Wunsch einer Zusage: anhalten, die Zusage nennen und fragen.
3. Stimmt Thomas zu, ändern sich Zusage, Code und Test im selben Commit. Das Datum kommt in den Abschnitt „Änderungen“.
4. Tests, die hier als Schutz stehen, werden nicht gelöscht, übersprungen oder abgeschwächt, damit etwas grün wird.
   `server/test/contract_test.dart` prüft, dass es jeden von ihnen gibt.
5. App und Zentrale haben getrennte Verträge.

Das ist eine Arbeitsregel für die Entwicklung, kein Rechtstext und keine Zusage an Betreiber oder Nutzer.

## Wer verantwortlich ist

### Z1 Wer eine Zentrale betreibt, ist für sie verantwortlich
Jede Person darf eine installieren. Die Einrichtung im Browser geht erst weiter, wenn die Hinweise für Betreiber gelesen und angehakt sind.
- Ort: `docs/anleitung/rechtliches.de.md`
- Ort: `docs/anleitung/rechtliches.en.md`
- Schutz: `server/test/contract_test.dart` „Z1 the setup asks for the notes for operators“

### Z2 Die Software nennt keinen fremden Betreiber
Kein Name, keine Adresse und keine Zentrale des Entwicklers in Seiten, Vorlagen, Installationsdateien oder Anleitungen für Betreiber.
- Schutz: `server/test/contract_test.dart` „Z2 no operator is named in the software“

### Z3 Rechtstexte schreibt der Betreiber, die Zentrale liefert sie aus
Impressum, Datenschutz und Nutzungsbedingungen stehen unter `/operator` → „Rechtliches“. App und Browser zeigen sie mit dem Hinweis, dass sie
vom Betreiber stammen und nicht vom Anbieter der App. Eine Vorlage mit offenen [Platzhaltern] wird nie veröffentlicht.
- Ort: `server/pb_hooks/lib/legal.js`
- Schutz: `server/test/legal_test.dart` „texts written on the server replace the address and reach the app“
- Schutz: `server/test/legal_test.dart` „a text with open placeholders or of an unknown kind is refused“

### Z4 Die Vorlagen gelten nur für eigene, gemeinfreie und frei lizenzierte Lieder
Gedacht für Bands mit eigenen Liedern und Orchester oder Chöre mit alten Werken. Keine Vorlage für fremde geschützte Lieder und keine für
offene Anmeldung. Sie sagen, dass sie keine Rechtsberatung und nicht fachlich geprüft sind. Nichts heißt „rechtssicher“.
- Ort: `server/pb_hooks/pages/legal_templates.js`
- Schutz: `server/test/contract_test.dart` „Z4 the templates are for own, public domain and freely licensed songs“

## Konto und Zustimmung

### Z5 Neue Konten bestätigen ihre Adresse per Link, sobald ein Postfach eingetragen ist
Der Betreiber kann es abschalten. Ohne Postfach geht die Anmeldung wie bisher, mit Zustimmung in der App. Konten von vorher bleiben immer nutzbar.
- Ort: `server/pb_hooks/lib/registration.js`
- Schutz: `server/test/mail_confirmation_test.dart` „without a mailbox, or when it is turned off, signs in at once; accounts from before always do“
- Schutz: `server/test/mail_confirmation_test.dart` „an installation with a mail server from before keeps its accounts“

### Z6 Auf der Seite hinter dem Link stimmt die Person den Nutzungsbedingungen zu
Der Text steht dort ganz, ein leerer Haken muss gesetzt werden. Vorher ist keine Anmeldung möglich. Ändert sich der Text inzwischen, zählt nur
die Zustimmung zur neuen Fassung. Das Öffnen des Links allein bewirkt nichts.
- Ort: `server/pb_hooks/lib/account_links.js`
- Schutz: `server/test/mail_confirmation_test.dart` „opens the link, reads the terms and agrees before it can sign in“

### Z7 Jede Zustimmung ist dokumentiert
Konto, Fassung mit vollem Wortlaut, Zeitpunkt und Weg (App oder E-Mail). Keine IP-Adresse. Nur der Betreiber sieht es. Mit dem Konto verschwindet
der Nachweis. Neue Fassung heißt neue Zustimmung; wer noch nicht zugestimmt hat, wird gebeten, aber nicht ausgesperrt.
- Ort: `server/pb_hooks/lib/legal.js`
- Schutz: `server/test/mail_confirmation_test.dart` „the proof has the wording of every version, until the account is deleted“
- Schutz: `server/test/legal_test.dart` „people agree to a wording; another one needs a new agreement“

### Z8 Das Postfach lässt sich unter `/operator` eintragen, das Passwort kommt nie wieder heraus
Gespeichert wird erst, wenn eine Testmail hinausging. Das gespeicherte Passwort geht nur an den Server, für den es eingegeben wurde. Steht SMTP in der
Konfiguration, gilt nur das.
- Ort: `server/pb_hooks/lib/mail_settings.js`
- Schutz: `server/test/mail_confirmation_test.dart` „is entered at /operator, and the password never comes out“
- Schutz: `server/test/mail_confirmation_test.dart` „one that does not work is not saved“
- Schutz: `server/test/mail_confirmation_test.dart` „only the operator may, and the configuration wins“

## Vorsichtige Vorgaben

### Z9 Neue Zentralen sind geschlossen
Konten nur mit Einladung. Private Bibliotheken und „Gemeinsam singen“ sind aus, bis der Betreiber sie einschaltet.
- Schutz: `server/test/registration_test.dart` „sign-up without or with a bad invitation is refused“
- Schutz: `server/test/private_libraries_test.dart` „off at first; the operator turns it on, the person starts it“
- Schutz: `server/test/guest_sets_test.dart` „off at first; who may release, and what makes no sense“

### Z10 Inhalte lassen sich melden und sperren
Meldungen gehen an den Betreiber, nicht an die Gruppe. Gesperrtes verschwindet von allen Geräten; zurückholen kann nur der Betreiber.
- Ort: `server/pb_hooks/lib/content_reports.js`
- Schutz: `server/test/content_reports_test.dart` „only who sees it can report it, and only operators see reports“
- Schutz: `server/test/content_reports_test.dart` „blocked content is gone, the group cannot bring it back, the operator can“

### Z11 Die Zentrale bringt keine Lieder mit
Auch die Tests nutzen nur gemeinfreie oder eigens geschriebene Stücke.
- Schutz: `server/test/contract_test.dart` „Z11 no songs come with the server“

## Zusammenspiel und Veröffentlichen

### Z12 Ältere Apps gehen weiter
Eine neue Zentrale sperrt keine ältere App aus, nur weil diese etwas Neues nicht kennt.
- Schutz: `server/test/legal_test.dart` „people agree to a wording; another one needs a new agreement“

### Z13 Veröffentlicht und live geschaltet wird nur mit eigener Freigabe
Release, Image und das Update einer laufenden Zentrale brauchen jedes Mal ein ausdrückliches Ja von Thomas. Fertige Arbeit auf `main` ist noch
keine Freigabe. Veröffentlichte Migrationen werden nie geändert.
- Schutz: Arbeitsregel, kein Test möglich

### Z14 Die Software heißt Songvelope
Sichtbar steht nirgends mehr der frühere Name „SongSetCentral“, auch nicht „SongSet“.
- Grund: Seit November 2026 gibt es im App Store eine fremde App „SongSet“ für denselben Zweck.
- Ausnahme: Technisches bleibt, damit laufende Zentralen ihre Daten und Updates behalten: Befehl, Dienst und Ordner `songsetcentral`,
  Dateiname der Pakete, Datenordner auf Mac und Windows. Das Docker-Image gibt es zusätzlich weiter unter dem alten Namen.
- Schutz: `server/test/contract_test.dart` „Z14 the software is called Songvelope“
- Schutz: `server/test/contract_test.dart` „Z14 installations from before the new name still update“

## Änderungen

| Datum | Was |
|---|---|
| 2026-12-31 | Erste Fassung nach den Vorgaben von Thomas |
| 2026-12-31 | Neuer Name Songvelope (Z14) |
