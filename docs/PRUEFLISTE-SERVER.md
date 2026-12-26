# Prüfliste für den Server

Nur was Tests nicht zeigen können oder was du entscheiden musst. Der [Serverlauf](SERVERLAUF.md) nennt, was schon geprüft ist.
Der Zweig ist seit dem 2026-12-26 in `main`. Alles gilt erst, wenn die nächste Version veröffentlicht und auf https://ssc.t-velope.cc eingespielt ist.

## Die 10 wichtigsten Punkte (rund 30 Minuten)

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| 1 | Nach dem Update die App auf iPhone und iPad öffnen | Alles ist da, der Abgleich läuft, nichts ist doppelt | |
| 2 | Betreiberzugang anlegen (Befehl `superuser upsert`, Passwort in den Passwortspeicher) und `/operator` öffnen | Seite zeigt Version, Sicherung, Platz; keine Namen oder Titel | |
| 3 | Dort „Jetzt prüfen“ | Keine Fehler. Cloudflare steht davor: Proxy, große Dateien und Echtzeit müssen „in Ordnung“ sein | |
| 4 | Dort „Testmail an mich“, danach in der App „Passwort vergessen“ mit deinem Konto | Beide Mails kommen an, nicht im Spam, sehen auf dem iPhone gut aus, hell und dunkel | |
| 5 | Entfällt durch Entscheidung B | Die Warnung zur zweiten Kopie bleibt und ist in Ordnung | entfällt |
| 6 | Entfällt durch Entscheidung B | Ohne zweite Kopie wird der Schlüssel nicht gebraucht | entfällt |
| 7 | „Wiederherstellung proben“ | „Gelungen“ mit der richtigen Zahl an Konten und Stücken | |
| 8 | `/account` auf dem iPhone: anmelden, Daten herunterladen, ZIP öffnen | ZIP öffnet sich in „Dateien“, Inhalt ist verständlich | |
| 9 | „Überall abmelden“ | App meldet auf jedem Gerät, dass man sich neu anmelden muss; nichts geht verloren | |
| 10 | In der App eine Einladung für eine Person erstellen (Gruppe → Einladen → Höchstens 1), Link auf einem zweiten Gerät benutzen, dann noch einmal mit einem anderen Konto | Beim zweiten Mal: Einladung aufgebraucht, verständliche Meldung in der App | |

## Weitere Punkte

| Nr. | Tun | Erwartung | Ergebnis |
|---|---|---|---|
| 11 | Texte der Seiten und Mails lesen, auch Englisch | Ton passt zu dir | |
| 12 | Anleitung „Notfall“ lesen, als wäre gerade etwas kaputt | Jeder Schritt ist klar | |
| 13 | Compose-Datei für NAS auf einem echten NAS ausprobieren, falls vorhanden | Startet; Kopien landen im Ordner | |
| 14 | Mac- und Windows-Paket auf einem echten Rechner: starten, `diagnose`, `backup` | Läuft wie in der Anleitung | |
| 15 | Schlüssel für Webseiten einschalten und Termine auf einer Testseite anzeigen | Liste erscheint; nach „Widerrufen“ nicht mehr | |
| 16 | Protokoll einer Gruppe ansehen, nachdem jemand Rollen geändert hat | Einträge stimmen und sind verständlich | |

## Entscheidungen

B bis E am 2026-12-26 von Thomas entschieden, überall die Empfehlung. Alles ist schon so eingestellt.

**A. Zusammenführen.** Der Zweig ändert nur den Server; ältere Apps arbeiten weiter.
- [ ] Mit 0.1.5 zusammen veröffentlichen
- [x] Als eigene Version direkt danach (**Empfehlung**: so weißt du bei einem Fehler, woher er kommt)

**B. Wohin geht die zweite Kopie der Sicherungen von ssc.t-velope.cc?**
- [x] Nirgends zusätzlich: Der Server wird nachts schon als Ganzes woanders gesichert (**Empfehlung**; `diagnose` zeigt dann weiter eine Warnung)
- [ ] Ordner auf einem zweiten eigenen Server
- [ ] Online-Speicher (S3), kostet meist extra

**C. Protokoll für Admins: wie lange?**
- [x] 90 Tage (**Empfehlung**, so eingestellt)
- [ ] 30 Tage
- [ ] gar nicht (`SSC_AUDIT_DAYS=0`)

**D. E-Mail bei Anmeldung an einem neuen Gerät.** PocketBase verschickt sie, sobald E-Mail eingerichtet ist; jetzt auf Deutsch und Englisch.
- [x] Behalten (**Empfehlung**)
- [ ] Abschalten

**E. Schlüssel für Webseiten**
- [x] Anbieten, anfangs aus (**Empfehlung**, so gebaut)
- [ ] Ganz weglassen

## Nötige Änderungen an der App

Die ersten beiden sind seit dem 2026-12-26 gebaut; Zentralen vor 0.1.6 bekommen die alte Einladung ohne Rückfrage.

| Was | Warum |
|---|---|
| Unter „Profil“ ein Link „Konto im Browser verwalten“ auf `<Zentrale>/account` | sonst findet die Kontoseite niemand |
| Beim Einladen Ablauf (`days`) und Höchstzahl (`max_uses`) anbieten | der Server kann es, die App fragt es noch nicht; ohne Angabe gilt wie bisher 7 Tage, beliebig viele |
| Später: Protokoll und Speicher je Gruppe in der App anzeigen | Sammlung `audit_log` und `/api/ssc/organizations/{id}/storage/groups` sind da |

## Nötige Änderungen an der Datenschutzerklärung

Entwurf de/en zum Freigeben: [`entwuerfe/datenschutz-0.1.6.md`](entwuerfe/datenschutz-0.1.6.md). Punkt 3 entfällt durch Entscheidung B.

1. **Protokoll:** Die Zentrale hält fest, wer Rollen ändert, Personen einlädt oder entfernt und Inhalte löscht. Das sehen die Admins der Organisation. Speicherdauer 90 Tage; beim Löschen des Kontos wird der Name sofort entfernt.
2. **Auskunft:** Jeder kann seine Daten selbst unter `/account` herunterladen.
3. **Sicherungen:** Falls B nicht „nirgends“ ist: Ort und Anbieter der verschlüsselten Kopien, Aufbewahrung 30 Kopien. Gelöschte Daten bleiben so lange in Sicherungen.
4. **E-Mails:** Hinweis bei Anmeldung an einem neuen Gerät, mit Zeit, IP-Adresse und Gerät.
5. **Zugang für Webseiten:** Eine Organisation kann Termine (Titel, Zeit, Ort), Setlisten und Songtitel öffentlich abrufbar machen; keine Angaben zu Personen.
