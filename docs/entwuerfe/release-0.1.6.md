# Text zur Veröffentlichung von 0.1.6 (Entwurf)

Kapo und Tonart direkt im Song, schneller durch die Songliste, und mehr Werkzeug für alle, die eine Zentrale betreiben.

**Neu in der App**
- **Kapo** auch bei Text und Akkorden: Der Klang bleibt, die Griffe passen sich an, auch auf der Bühne und im Liederheft.
- **Tonart und Schritte** stehen zusammen und lassen sich beide ändern. Eine Tonart lässt sich als eigene Fassung speichern; der Song öffnet dann damit.
- **Songliste** nach Titel oder Interpret, mit Trennlinien und Sprung zum Buchstaben. Umlaute stehen beim richtigen Buchstaben.
- **Einladungen** mit Ablauf und Höchstzahl.
- **„Konto im Browser verwalten“** unter Einstellungen → Sicherheit.

**Neu für Mitglieder und Admins (Seite `/account`)**
- Eigene Daten herunterladen, alle Geräte abmelden.
- Protokoll über Rollen, Einladungen und Gelöschtes, 90 Tage lang; Speicher je Gruppe.
- Schlüssel, um Termine und Setlisten auf einer eigenen Webseite zu zeigen; anfangs aus.
- E-Mails auf Deutsch und Englisch, auch bei Anmeldung an einem neuen Gerät.

**Neu für Betreiber**
- Betreiberseite `/operator` und Befehl `diagnose`.
- Verschlüsselte zweite Kopie der Sicherungen (Ordner oder S3), Probe der Wiederherstellung.
- Rückkehr zur vorigen Version, Umzug einer Organisation auf eine andere Zentrale.
- Beispiele für Caddy, nginx, Traefik und NAS. Kleineres Docker-Image ohne Sonderrechte.

**Behoben**
- Die Notenansicht nannte nach dem Transponieren eine falsche Tonart, wenn man sie erneut öffnete.
- Nach dem Zurückspielen einer Sicherung konnten Geräte neue Änderungen übersehen.

**Aktualisieren:** neue Version holen und starten; die Zentrale sichert ihre Daten vorher selbst. Ältere Apps arbeiten weiter.

- **Einrichten:** [Anleitung](https://github.com/tvyzqx/songsetcentral-server/blob/main/docs/anleitung/installation.de.md) · [Guide in English](https://github.com/tvyzqx/songsetcentral-server/blob/main/docs/anleitung/installation.en.md)

**Noch nicht geprüft:** Start auf echten Mac- und Windows-Rechnern, das ARM-Paket und ein NAS auf echten Geräten.

**Lizenz:** Server MIT, auf Basis von setDING und PocketBase. Die Web-App ist frei nutzbar und veränderbar, darf aber nicht verkauft werden (MIT mit Commons Clause).
