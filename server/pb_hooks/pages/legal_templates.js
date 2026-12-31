"use strict";
// Templates for the operator's own texts, shown at /operator → „Rechtliches“.
// Everything in [brackets] has to be filled in; the server takes no text with
// brackets. Without warranty, not reviewed by a lawyer, written for private,
// free servers in Germany: own songs, public domain and free licences.
const LEGAL_TEMPLATES = {
  imprint: {
    de: `# Wer diese Zentrale betreibt
[Vorname Nachname]
[Straße und Hausnummer]
[Postleitzahl und Ort]

E-Mail: [E-Mail]

Diese Zentrale ist privat und kostenlos. Sie ist für [Name der Band, des Orchesters oder Chors] bestimmt.`,
    en: `# Who runs this server
[First name and last name]
[Street and number]
[Postcode, town and country]

Email: [email]

This server is private and free of charge. It is meant for [name of the band, orchestra or choir].`,
  },
  privacy: {
    de: `Fassung vom [Datum]

# Verantwortlich
[Name, Anschrift, E-Mail]

# Was gespeichert wird und wie lange
- Dein Konto: Name, E-Mail-Adresse und Passwort (nur als Prüfwert), bis du es löschst. Grundlage: Art. 6 Abs. 1 Buchst. b DSGVO.
- Inhalte deiner Gruppen: Songs, Noten, Dateien, Setlisten, Aufnahmen, Anmerkungen und wer sie wann geändert hat, bis sie gelöscht werden, danach 30 Tage im Papierkorb. Grundlage: Art. 6 Abs. 1 Buchst. b DSGVO.
- Planung: Termine, Zu- und Absagen, Umfragen, Besetzung und Lesebestätigungen, ebenso lange. Grundlage: Art. 6 Abs. 1 Buchst. b DSGVO.
- Private Bibliothek, falls du sie einschaltest: zum Abgleich deiner Geräte, bis du sie löschst. Grundlage: Art. 6 Abs. 1 Buchst. b DSGVO.
- Zustimmung zu den Nutzungsbedingungen: Fassung, Zeitpunkt und ob in der App oder über den Link in der E-Mail, bis du dein Konto löschst. Grundlage: Art. 6 Abs. 1 Buchst. f DSGVO.
- Protokoll der Verwaltung: wer Personen, Rollen und Einstellungen ändert oder Inhalte löscht, 90 Tage. Grundlage: Art. 6 Abs. 1 Buchst. f DSGVO.
- Zugriffsprotokoll mit IP-Adresse, zur Sicherheit: [Zahl] Tage. Grundlage: Art. 6 Abs. 1 Buchst. f DSGVO.
- Gemeldete Inhalte: Meldung, wer gemeldet hat und Entscheidung, drei Jahre nach Abschluss. Grundlage: Art. 6 Abs. 1 Buchst. f DSGVO.

# Wer sieht was
Mitglieder deiner Gruppe sehen deinen Namen, deine Rolle und die Inhalte der Gruppe. Admins sehen Namen und Rollen der ganzen Organisation. Als Betreiber kann ich technisch auf alles zugreifen, tue das aber nur, wenn der Betrieb oder eine Meldung es verlangt.

# Andere Menschen
Trage andere nur ein und teile Aufnahmen nur, wenn die Personen einverstanden sind.

# Gemeinsam singen
Gäste brauchen kein Konto. Die Zentrale speichert eine Kopie der gezeigten Texte bis zum Ende der Freigabe, höchstens 24 Stunden.

# Kalender-Adresse
Wer deine geheime Adresse kennt, kann die Termine deiner Gruppen lesen. Du kannst sie jederzeit sperren.

# E-Mail
Nur zum Bestätigen deiner Adresse, für vergessene Passwörter, neue Anmeldungen und Meldungen, über [Mailanbieter oder „keinen“].

# Dienstleister
[Anbieter des Servers und Ort, vorgeschaltete Dienste wie Cloudflare, Speicher der Sicherungen; zu Hause „keine“]

# Sicherungen
Täglich, aufbewahrt [Dauer]. Gelöschtes kann bis dahin darin enthalten sein.

# Deine Rechte
Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Übertragbarkeit und Widerspruch. Schreibe an [E-Mail]. Dein Konto löschen und deine Daten herunterladen kannst du auch selbst in der App. Du kannst dich bei einer Datenschutzbehörde beschweren: [zuständige Behörde].`,
    en: `Version of [date]

# Controller
[Name, address, email]

# What is stored and for how long
- Your account: name, email address and password (only as a hash), until you delete it. Basis: Art. 6(1)(b) GDPR.
- Content of your groups: songs, scores, files, setlists, recordings, annotations and who changed them when, until they are deleted, then 30 days in the trash. Basis: Art. 6(1)(b) GDPR.
- Planning: events, replies, polls, lineup and read marks, for the same time. Basis: Art. 6(1)(b) GDPR.
- Private library, if you turn it on: to sync your devices, until you delete it. Basis: Art. 6(1)(b) GDPR.
- Agreement to the terms of use: version, time and whether in the app or through the link in the email, until you delete your account. Basis: Art. 6(1)(f) GDPR.
- Administration log: who changes people, roles and settings or deletes content, 90 days. Basis: Art. 6(1)(f) GDPR.
- Access log with IP address, for security: [number] days. Basis: Art. 6(1)(f) GDPR.
- Reported content: the report, who reported it and the decision, three years after it is closed. Basis: Art. 6(1)(f) GDPR.

# Who sees what
Members of your group see your name, your role and the content of the group. Admins see the names and roles of the whole organization. As the operator I can technically access everything, but do so only where running the server or a report requires it.

# Other people
Only enter others and only share recordings if these people agree.

# Sing together
Guests need no account. The server keeps a copy of the lyrics shown until the release ends, at most 24 hours.

# Calendar address
Whoever knows your secret address can read the dates of your groups. You can block it at any time.

# Email
Only to confirm your address, for forgotten passwords, new sign-ins and reports, through [mail provider or “none”].

# Service providers
[Provider of the server and place, services in front of it such as Cloudflare, storage of the backups; at home “none”]

# Backups
Daily, kept for [period]. Deleted data may remain in them until then.

# Your rights
You have the right to access, rectification, erasure, restriction, portability and objection. Write to [email]. You can also delete your account and download your data yourself in the app. You can complain to a data protection authority: [authority in charge].`,
  },
  terms: {
    de: `# Nutzungsbedingungen für [Name der Zentrale]
Fassung 1 vom [Datum]

# 1. Wer betreibt diese Zentrale
[Name, Anschrift, E-Mail]. Die Zentrale ist kostenlos und privat. Sie ist für [Name der Band, des Orchesters oder Chors] bestimmt. Die Entwickler der Software SongSetCentral betreiben sie nicht.

# 2. Wer mitmachen darf
Nur eingeladene Personen. Bist du unter 16, brauchst du die Erlaubnis deiner Eltern. Gib deine Zugangsdaten und Einladungen nicht weiter.

# 3. Was du speichern und teilen darfst
Nur Lieder, Texte, Noten, Arrangements und Dateien,
- a) die du oder ihr selbst geschrieben habt, wenn alle Beteiligten einverstanden sind,
- b) die gemeinfrei sind: Komponist, Textdichter und Bearbeiter sind seit mehr als 70 Jahren tot, und auch die benutzte Ausgabe ist frei, oder
- c) deren Lizenz das Speichern und Teilen in der Gruppe ausdrücklich erlaubt.

Weißt du es nicht sicher, lade es nicht hoch. Das gilt auch für deine private Bibliothek auf dieser Zentrale.

# 4. Was nicht erlaubt ist
- fremde geschützte Liedtexte, Akkordblätter und Noten ohne Erlaubnis, auch abgeschrieben oder transponiert
- Scans, Fotos und PDF gekaufter oder geliehener Noten, außer die Lizenz erlaubt es
- Aufnahmen von Personen, die nicht einverstanden sind, und Mitschnitte fremder Musik
- Beleidigendes, Verbotenes und alles, was die Technik stört

# 5. Gemeinsam singen (Anzeige für Gäste)
Nur mit Liedern nach Nummer 3. Lizenzen müssen auch das Zeigen für Gäste erlauben. [Streichen, falls ausgeschaltet.]

# 6. Deine Verantwortung
Deine Inhalte bleiben deine. Du erlaubst mir, sie zu speichern, zu sichern und den Mitgliedern deiner Gruppe anzuzeigen, soweit das für den Betrieb nötig ist. Du stehst dafür ein, dass du sie teilen darfst. Verletzt du schuldhaft fremde Rechte und werde ich deshalb in Anspruch genommen, ersetzt du mir den Schaden, soweit du ihn zu vertreten hast.

# 7. Rechtsverletzung melden
Schreibe an [E-Mail] und nenne: welches Lied oder welche Datei, wo es zu finden ist, welches Recht verletzt ist, deinen Namen und deine E-Mail-Adresse und dass deine Angaben nach bestem Wissen stimmen.

So geht es weiter:
1. Ich bestätige den Eingang.
2. Ich prüfe die Meldung so schnell wie möglich, spätestens nach 3 Tagen. Ist der Verstoß wahrscheinlich, sperre ich den Inhalt sofort.
3. Ich informiere die Person, die ihn eingestellt hat. Sie kann sich 7 Tage lang äußern, zum Beispiel mit einer Erlaubnis.
4. Ich entscheide, ob der Inhalt gelöscht oder wieder freigegeben wird, und teile das beiden mit Grund mit.
5. Bei wiederholten Verstößen sperre ich das Konto.

Ich entscheide selbst, nicht ein Programm. Wer nicht einverstanden ist, kann widersprechen oder ein Gericht anrufen.

# 8. Betrieb und Sicherung
Ich gebe mir Mühe, sichere aber keine ständige Verfügbarkeit zu. Behalte eigene Kopien deiner Inhalte. Stelle ich die Zentrale ein, sage ich es möglichst 30 Tage vorher.

# 9. Haftung
Ich hafte unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit und wo das Gesetz es zwingend vorsieht. Bei einfacher Fahrlässigkeit hafte ich nur, wenn ich eine wesentliche Pflicht verletze, auf deren Einhaltung du vertrauen darfst, und nur für den typischen, vorhersehbaren Schaden. Sonst hafte ich nicht.

# 10. Ende
Du kannst dein Konto jederzeit in der App löschen. Ich kann es bei Verstößen sofort sperren, sonst mit 30 Tagen Vorlauf beenden.

# 11. Änderungen
Neue Fassungen teile ich vorher mit. Sie gelten für dich erst, wenn du zustimmst. Stimmst du nicht zu, kannst du deine Daten mitnehmen und dein Konto löschen.

# 12. Datenschutz und Recht
Es gilt die Datenschutzerklärung dieser Zentrale. Es gilt deutsches Recht; zwingende Verbraucherrechte des Landes, in dem du lebst, bleiben bestehen.`,
    en: `# Terms of use for [name of the server]
Version 1 of [date]

# 1. Who runs this server
[Name, address, email]. The server is free of charge and private. It is meant for [name of the band, orchestra or choir]. The developers of the SongSetCentral software do not run it.

# 2. Who may join
Invited people only. If you are under 16, you need your parents' permission. Do not pass on your sign-in details or invitations.

# 3. What you may store and share
Only songs, lyrics, scores, arrangements and files
- a) that you or your group wrote, if everyone involved agrees,
- b) that are in the public domain: composer, lyricist and arranger died more than 70 years ago, and the edition used is free as well, or
- c) whose licence expressly allows storing and sharing them within the group.

If you are not sure, do not upload it. This also applies to your private library on this server.

# 4. What is not allowed
- other people's protected lyrics, chord sheets and scores without permission, even if typed or transposed
- scans, photos and PDFs of bought or hired sheet music, unless the licence allows it
- recordings of people who have not agreed, and recordings of other people's music
- anything abusive, illegal or harmful to the system

# 5. Sing together (display for guests)
Only with songs under number 3. Licences must also allow showing them to guests. [Delete if switched off.]

# 6. Your responsibility
Your content remains yours. You allow me to store it, back it up and show it to the members of your group as far as running the server requires. You are answerable for being allowed to share it. If you culpably infringe the rights of others and claims are made against me for that reason, you compensate me for the damage you are responsible for.

# 7. Reporting an infringement
Write to [email] and state: which song or file, where it is, which right is infringed, your name and email address, and that your information is correct to the best of your knowledge.

What happens next:
1. I confirm receipt.
2. I check the report as soon as possible, after 3 days at the latest. If an infringement is likely, I block the content at once.
3. I inform the person who added it. They have 7 days to respond, for example with a permission.
4. I decide whether the content is deleted or restored and tell both sides, with reasons.
5. After repeated infringements I block the account.

I decide myself, not a program. Anyone who disagrees can object or go to court.

# 8. Operation and backups
I do my best but do not promise constant availability. Keep your own copies. If I close the server, I will say so 30 days in advance where possible.

# 9. Liability
My liability is unlimited for intent and gross negligence, for injury to life, body or health, and where the law requires it. For simple negligence I am liable only if I breach an essential duty you may rely on, and only for typical, foreseeable damage. Otherwise I am not liable.

# 10. Ending
You can delete your account in the app at any time. I can block it at once in case of infringements, otherwise end it with 30 days' notice.

# 11. Changes
I announce new versions beforehand. They apply to you only once you agree. If you do not agree, you can take your data with you and delete your account.

# 12. Privacy and law
The privacy policy of this server applies. German law applies; mandatory consumer rights of the country you live in remain unaffected.`,
  },
};
