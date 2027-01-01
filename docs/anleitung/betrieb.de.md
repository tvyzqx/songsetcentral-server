# Die Zentrale betreiben

[In English](betrieb.en.md) · [En español](betrieb.es.md) · [En français](betrieb.fr.md) · [In italiano](betrieb.it.md) · [Installation](installation.de.md) · [Umzug](umzug.de.md) · [Notfall](notfall.de.md)

Einmal eingerichtet, braucht die Zentrale wenig: ab und zu ein Blick auf die Betreiberseite und ein Update.

In dieser Anleitung steht vor jedem Befehl, was zu deiner Installation passt:

| | So beginnt jeder Befehl | Beispiel |
|---|---|---|
| Linux | `sudo songsetcentral` | `sudo songsetcentral diagnose` |
| Docker | `./zentrale.sh` ([Datei](../../install/zentrale.sh) neben die Compose-Datei legen) | `./zentrale.sh diagnose` |
| Mac | `"./Songvelope starten.command"` | `"./Songvelope starten.command" diagnose` |
| Windows | `"Songvelope starten.bat"` | `"Songvelope starten.bat" diagnose` |

## Betreiberseite

Öffne `https://deine-adresse/operator`. Dort verwaltest du die ganze Zentrale:

| Bereich | Was dort geht |
|---|---|
| Überblick | Zahlen, und was deine Aufmerksamkeit braucht |
| Organisationen | anlegen, umbenennen, Speicher begrenzen, Rollen ändern, schließen, zurückholen, endgültig löschen |
| Konten | suchen, sehen, wer wo welche Rolle hat, Link für ein neues Passwort |
| Regeln | private Bibliotheken, Gemeinsam singen, Kopieren von Songs, Bestätigen neuer Konten per E-Mail |
| Rechtliches | Impressum, Datenschutz und Nutzungsbedingungen, mit Vorlagen ([Hinweise](rechtliches.de.md)); wer wann welchem Wortlaut zugestimmt hat |
| Meldungen | gemeldete Inhalte sperren, wieder freigeben oder löschen |
| Betrieb | Prüfung, Sicherungen, Speicherplatz, E-Mail, Fehler |

Du siehst Namen, E-Mail-Adressen, Rollen und Zahlen, aber keine Songtitel, Texte, Noten oder Termine; nur bei einer Meldung den gemeldeten Titel. Private Bibliotheken
erscheinen nur als Zahl. Was du an einer Organisation änderst, steht in ihrem Protokoll als „Betreiber der Zentrale“.

Der Zugang ist ein eigener, nicht dein Songvelope-Konto. Einmal anlegen:

- Linux: `sudo songsetcentral admin DEINE@MAIL`
- Docker: `docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert DEINE@MAIL PASSWORT`

Mit diesem Zugang kommt man auch in die Verwaltung der Datenbank. Nimm ein langes Passwort und gib es nicht weiter.

## Organisationen

Eine Organisation ist ein Verein, eine Schule oder einfach eine Band. Eine Zentrale kann beliebig viele haben; sie sehen
nichts voneinander.

- **Anlegen:** Name eintragen und wählen, wer sie verwaltet: jemand mit Konto auf dieser Zentrale, oder ein Einladungslink. Wer
  ihn öffnet, wird Admin. Er geht einmal und gilt 7 Tage.
- **Gruppen und Leute** richten die Admins in der App ein, unter „Gruppen“ → Name der Organisation.
- **Schließen** nimmt allen Mitgliedern den Zugang. 30 Tage lang lässt sich alles zurückholen, danach löscht die Zentrale es
  endgültig. **Sofort endgültig löschen** braucht den Namen der Organisation. Konten bleiben immer.
- Eine Organisation behält immer mindestens einen Admin.

Ob sich jede Person selbst ein Konto und eine Organisation anlegen darf, bestimmt `SSC_REGISTRATION` (siehe Einstellungen).

## Songs in die eigene Bibliothek kopieren

Dürfen Mitglieder Songs ihrer Gruppen für sich kopieren und beim Verlassen behalten? Drei Ebenen entscheiden, die obere sticht:

| Wer | Auswahl |
|---|---|
| Betreiber, unter „Regeln“ | Organisationen und Gruppen entscheiden (Vorgabe), überall erlaubt, nirgends erlaubt |
| Organisation, in der App unter „Regeln“ | jede Gruppe entscheidet (Vorgabe), überall erlaubt, nirgends erlaubt |
| Gruppe, in den Gruppeneinstellungen | ja, nein, oder nach Art: Bands ja, sonst nein. Die Leitung darf hier immer |

„Nirgends“ gilt auch für Leitungen. Die App hält sich daran, ältere Versionen der App kennen nur die Einstellung der Gruppe.
Technisch verhindern lässt sich eine Kopie nicht: Wer einen Song sieht, kann ihn auch ausgeben.

## Private Bibliotheken

Damit gleicht eine Person ihre eigenen Stücke zwischen ihren Geräten ab. Andere sehen sie nicht, auch nicht die Admins ihrer
Organisationen. Verschlüsselt sind sie nicht: Wer die Datenbank verwaltet, kann technisch hineinsehen.

Auf der Betreiberseite wählst du, wer das darf:

| Stufe | Wirkung |
|---|---|
| Niemand (Vorgabe) | keine privaten Bibliotheken |
| Jede Person mit Konto | alle können es für sich einschalten |
| Jede Organisation entscheidet | die Admins schalten es in der App für ihre Mitglieder frei, anfangs ist es aus. Es reicht, wenn eine Organisation es erlaubt |

Eingeschaltet wird es immer von der Person selbst. Den Speicherplatz je Person legst du fest, vorgegeben ist 1 GB.

Fällt die Erlaubnis weg, lässt sich die Bibliothek noch 30 Tage lesen und auf Geräte abgleichen, dann löscht die Zentrale sie.
Auf den Geräten bleibt alles. Mit **Sofort löschen** wartest du die Frist nicht ab. Ältere Sicherungen der Zentrale enthalten
die Stücke weiter, bis sie selbst gelöscht werden.

## Gemeinsam singen

Leitung und Planer können eine Setliste für höchstens 24 Stunden freigeben. Gäste scannen einen QR-Code und lesen die Texte im
Browser mit, ohne App und ohne Konto. Wer das darf, legst du unter `/operator` fest: niemand (Vorgabe), alle, die Setlisten planen,
oder jede Organisation entscheidet selbst. „Niemand“ beendet laufende Freigaben sofort.

**Nur für den privaten Rahmen.** Liedtexte sind meist geschützt, und der Schalter gibt niemandem Rechte daran. Ergänze deine
Datenschutzerklärung, bevor andere die Funktion nutzen. Gäste müssen die Zentrale erreichen: Ist sie nur im WLAN zu haben, brauchen sie dieses WLAN.

## Prüfen, was nicht stimmt

**Jetzt prüfen** auf der Betreiberseite oder der Befehl `diagnose` sieht nach Adresse, https, Proxy, großen Dateien,
Echtzeit, E-Mail, Schreibrechten, Platz und Uhrzeit. Zu jedem Fund steht dort, was zu tun ist.

![Die Prüfung mit drei Hinweisen und ihren Lösungen](bilder/pruefung-de.png)

## Sicherungen

Jede Nacht um 3 Uhr entsteht eine Sicherung, die letzten 14 bleiben. **Sie liegt auf demselben Computer.** Richte deshalb
eine zweite Kopie ein, die woanders liegt:

**Ordner**, zum Beispiel ein eingehängter Ordner eines NAS oder eine USB-Platte:

```
SSC_BACKUP_DIR=/mnt/nas/songsetcentral
```

Bei Docker zusätzlich die Zeile unter `volumes` in der Compose-Datei einschalten. Der Ordner muss für die Zentrale beschreibbar sein.
Linux: `sudo chown songsetcentral: ORDNER`, und der Dienst braucht die Erlaubnis dafür:
`sudo systemctl edit songsetcentral`, darin `[Service]` und `ReadWritePaths=ORDNER`.

**Online-Speicher (S3)**, zum Beispiel bei Hetzner, Backblaze oder auf einem zweiten NAS:

```
SSC_BACKUP_S3_ENDPOINT=https://s3.example.org
SSC_BACKUP_S3_BUCKET=mein-bucket
SSC_BACKUP_S3_KEY=…
SSC_BACKUP_S3_SECRET=…
```

Beides zusammen geht auch. Klappt eine Kopie nicht, versucht die Zentrale es jede Stunde neu und zeigt es auf der Betreiberseite.

**Der Schlüssel.** Die Kopien sind verschlüsselt. Den Schlüssel erzeugt die Zentrale bei der ersten Kopie. Zeige ihn mit
`backup-key` an und schreib ihn auf, am besten auf Papier oder in einen Passwortspeicher. **Ohne ihn sind die Kopien wertlos,
und auf den Kopien selbst steht er nicht.**

**Die Probe.** Jeden Sonntag spielt die Zentrale die letzte Sicherung in einen leeren Ordner zurück, von der zweiten Kopie,
wenn es eine gibt, und prüft alles. Sofort: **Wiederherstellung proben** oder `trial-restore`.

![Die Sicherungen auf der Betreiberseite](bilder/sicherungen-de.png)

## Aktualisieren und zurück

| | Neue Version | Zurück zur Version davor |
|---|---|---|
| Linux | `sudo songsetcentral update` | `sudo songsetcentral rollback` |
| Docker | `./zentrale.sh update` | `./zentrale.sh rollback` |
| Mac, Windows | neues Paket laden, alte Zentrale beenden, neue starten | altes Paket starten, vorher die Sicherung `before_update_…` zurückspielen |

Vor jedem Update sichert die Zentrale von selbst. `rollback` bringt Programm und Daten auf den Stand von vor dem Update.
**Was seitdem geändert wurde, fehlt dann in der Zentrale.** Es bleibt in der Sicherung `before_rollback_…`, und auf den
Geräten bleiben noch nicht gesendete Änderungen erhalten.

## Konten

- **Kontoseite** für alle: `https://deine-adresse/account`. Dort ändert jeder sein Passwort, meldet alle Geräte ab und lädt seine
  Daten als ZIP herunter.
- **Passwort vergessen, aber kein E-Mail-Versand:** `password-link ADRESSE` zeigt einen Link, der 30 Minuten gilt. Gib ihn nur
  dieser Person.
- **Postfach eintragen:** `/operator` → Betrieb → E-Mail. Mailserver, Port, Benutzername, Passwort und Absender stehen bei deinem
  Mailanbieter. Gespeichert wird nur, wenn eine Testmail an dich hinausgeht. Das Passwort zeigt die Seite nie wieder an.
- **Neue Konten bestätigen:** Mit Postfach bekommen neue Personen einen Link per E-Mail. Auf der Seite dahinter lesen sie deine
  Nutzungsbedingungen und stimmen zu, erst dann können sie sich anmelden. Bestehende Konten betrifft das nicht. Kommt bei jemandem
  keine E-Mail an, hilft `password-link ADRESSE`; das neue Passwort bestätigt die Adresse mit. Ältere Apps als 0.1.17 erklären
  das Warten auf die E-Mail nicht. Ausschalten: `/operator` → Regeln.
- **E-Mail testen:** `test-mail DEINE@MAIL` oder der Knopf auf der Betreiberseite. Nimmt der Mailserver eine Nachricht nicht an,
  versucht die Zentrale es einen Tag lang weiter.

## Verwaltung einer Organisation

In der App, auch im Browser, unter „Gruppen“ → Name der Organisation: Gruppen, Personen und ihre Rollen, Einladungen, Regeln,
Speicher, Protokoll und das Schließen der Organisation.

Auf der Kontoseite sehen Admins zusätzlich ihre Organisation, Gruppenleitungen ihre Gruppe:

- **Einladungen** mit Ablauf und Höchstzahl erstellen, ansehen, widerrufen
- **Speicher** je Gruppe
- **Protokoll:** wer Rollen geändert, eingeladen, entfernt oder gelöscht hat. Nach 90 Tagen wird es gelöscht
- **Zugang für die eigene Webseite:** siehe unten

![Die Verwaltung mit Einladungen und Protokoll](bilder/verwaltung-de.png)

## Termine auf der eigenen Webseite

Ein Admin schaltet den Zugang ein, die Leitung erstellt einen Schlüssel für Termine, Setlisten oder Songtitel. Texte, Noten,
Notizen und Namen von Personen gibt die Zentrale damit nie heraus. Beispiel:

```html
<ul id="termine"></ul>
<script>
  fetch("https://deine-adresse/api/ssc/read/events", { headers: { "X-SSC-Key": "ssc_…" } })
    .then((r) => r.json())
    .then(({ items }) => {
      for (const t of items) {
        const li = document.createElement("li");
        li.textContent = new Date(t.starts_at).toLocaleString("de-DE") + " " + t.title + ", " + t.location;
        document.getElementById("termine").append(li);
      }
    });
</script>
```

Der Schlüssel steht dann im Quelltext deiner Webseite. Das ist in Ordnung, weil er nur Angaben öffnet, die auch auf einem Plakat
stehen könnten. Willst du ihn nicht mehr, widerrufe ihn.

## Platz sparen

Gleiche Dateien belegen den Platz nur einmal; das erledigt die Zentrale jede Nacht (sofort: `dedupe`). Gelöschtes bleibt 30 Tage
im Papierkorb.

## Einstellungen für den Betrieb

Wo sie stehen, sagt die [Installation](installation.de.md#7-einstellungen).

| Einstellung | Bedeutung | Standard |
|---|---|---|
| `SSC_BACKUP_DIR` | Ordner für die zweite Kopie | aus |
| `SSC_BACKUP_S3_ENDPOINT`, `_BUCKET`, `_KEY`, `_SECRET`, `_REGION`, `_PREFIX` | Online-Speicher für die zweite Kopie | aus |
| `SSC_BACKUP_COPY_KEEP` | so viele Kopien bleiben je Ziel | `30` |
| `SSC_BACKUP_ENCRYPT` | `off` schaltet die Verschlüsselung der Kopien ab | `on` |
| `SSC_BACKUP_KEY` | eigener Schlüssel statt des erzeugten, mindestens 16 Zeichen | wird erzeugt |
| `SSC_BACKUP_TEST_CRON` | Zeitpunkt der Probe, `off` schaltet sie ab | `41 4 * * 0` |
| `SSC_AUDIT_DAYS` | so viele Tage bleibt das Protokoll, `0` schreibt keines | `90` |
| `SSC_LANG` | Sprache der Befehle: `de`, `en`, `es`, `fr` oder `it` | wie das System |
