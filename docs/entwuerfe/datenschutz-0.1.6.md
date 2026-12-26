# Datenschutzerklärung: Änderungen für 0.1.6 (Entwurf)

**Entwurf vom 2026-12-26, noch nicht freigegeben und nicht veröffentlicht.** Baut auf [`datenschutz-0.1.5.md`](datenschutz-0.1.5.md) auf; alles andere
bleibt, wie es ist. Quelle der veröffentlichten Fassung: Homepage-Repo, `src/pages/[lang]/songsetcentral/privacy.astro`. Erst zusammen mit 0.1.6 veröffentlichen.

Anlass: Kontoseite im Browser, Protokoll für Admins, Mail bei neuer Anmeldung, Schlüssel für Webseiten.
Entscheidungen vom 2026-12-26: keine weitere Kopie der Sicherungen, Protokoll 90 Tage, Anmelde-Mail bleibt, Schlüssel für Webseiten anfangs aus.

## 1. „Mit Konto auf ssc.t-velope.cc“, neue Absätze nach „Kalender-Adresse“

**Deutsch**
> Protokoll: Die Zentrale hält für die Admins deiner Organisation fest, wer Personen einlädt, aufnimmt oder entfernt, Rollen, Namen oder Einstellungen ändert und Inhalte löscht oder wiederherstellt. Der Eintrag nennt die handelnde und die betroffene Person, den Zeitpunkt und den Titel des Inhalts. Einträge werden nach 90 Tagen gelöscht. Löschst du dein Konto, verschwindet dein Name sofort daraus. Rechtsgrundlage: Art. 6 Abs. 1 Buchst. f DSGVO (nachvollziehbare Verwaltung).
>
> Anzeige auf Webseiten: Eine Organisation kann erlauben, dass ihre Gruppen kommende Termine (Titel, Art, Zeit, Ort), Setlisten (Name, Datum, Ort, Songs) und Songs (Titel, Interpret) auf einer Webseite zeigen. Das ist anfangs ausgeschaltet. Angaben zu Mitgliedern, Notizen, Texte, Noten und Dateien sind nie dabei. Was in einem Titel oder Ort steht, ist dann aber öffentlich lesbar.

**English**
> Log: For the admins of your organization, the server records who invites, adds or removes people, changes roles, names or settings, and deletes or restores content. An entry names the person who acted and the person concerned, the time and the title of the content. Entries are deleted after 90 days. If you delete your account, your name disappears from them at once. Legal basis: Art. 6(1)(f) GDPR (traceable administration).
>
> Display on websites: An organization can allow its groups to show upcoming dates (title, kind, time, place), setlists (name, date, place, songs) and songs (title, artist) on a website. This is off at first. Details of members, notes, lyrics, sheet music and files are never included. What is written in a title or place can then be read by everyone, however.

## 2. „E-Mail“ (ersetzt den bisherigen Absatz)

**Deutsch**
> E-Mail: Wenn du „Passwort vergessen“ nutzt, sendet unser eigener Mailserver dir einen Link. Meldet sich ein neues Gerät bei deinem Konto an, bekommst du eine Nachricht mit Zeitpunkt, IP-Adresse und Angaben zum Gerät oder Browser. Damit die Zentrale bekannte Geräte wiedererkennt, speichert sie eine Prüfsumme dieser Angaben.

**English**
> Email: If you use “Forgot password”, our own mail server sends you a link. When a new device signs in to your account, you receive a message with the time, IP address and details of the device or browser. To recognize known devices, the server stores a checksum of these details.

## 3. „Deine Rechte“ (Zusatz am Anfang)

**Deutsch**
> Deine Daten auf der Zentrale kannst du selbst herunterladen: in der App unter Einstellungen → Sicherheit → „Konto im Browser verwalten“. Die Datei enthält dein Konto, deine Mitgliedschaften, deine persönlichen Einträge und eine Liste dessen, was du deinen Gruppen gegeben hast. Dort kannst du auch alle Geräte abmelden.

**English**
> You can download your data on the server yourself: in the app under Settings → Security → “Manage account in the browser”. The file contains your account, your memberships, your personal entries and a list of what you gave to your groups. You can also sign out all devices there.

## 4. „Berechtigungen der App“ (Berichtigung)

Aus „Mitteilungen und Kalender: Erinnerungen und Termine, die du anlegst.“ wird:

**Deutsch**
> Mitteilungen: Erinnerungen, die du einschaltest.

**English**
> Notifications: reminders that you switch on.

Die App greift seit Build 5 nicht mehr auf den Kalender des Geräts zu; das Kalender-Abo läuft über die geheime Adresse.

## 5. „Sicherungen“: keine Änderung

Es gibt keinen zusätzlichen Ort. Die Angaben zu Contabo, Hetzner und den Fristen bleiben.

## Vor dem Veröffentlichen prüfen

- Reicht das berechtigte Interesse als Rechtsgrundlage für das Protokoll? 90 Tage sind kurz genug, um das zu begründen.
- Prüfsumme je Gerät: Das macht PocketBase, auf dem die Zentrale beruht, selbst. Aussage beruht auf dessen Verhalten, nicht auf eigenem Code.
- Am Code geprüft am 2026-12-26: Inhalt des Protokolls (`lib/audit.js`), der Schlüssel (`lib/read_keys.js`), der Auskunft (`lib/account.js`) und der Mail (`lib/mails.js`).
