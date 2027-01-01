# Notfall

[In English](notfall.en.md) · [En español](notfall.es.md) · [En français](notfall.fr.md) · [In italiano](notfall.it.md) · [Installation](installation.de.md) · [Betrieb](betrieb.de.md) · [Umzug](umzug.de.md)

**Ruhe bewahren: Jedes Gerät hat eine eigene Kopie der Noten und arbeitet ohne Zentrale weiter.** Ihr könnt proben und auftreten,
während du das hier löst. Lass die Apps installiert.

Wie die Befehle bei dir beginnen, steht in der [Tabelle zum Betrieb](betrieb.de.md).

| Was ist los? | Tun |
|---|---|
| Niemand erreicht die Zentrale | 1. `diagnose`. 2. `logs` zeigt die letzten Meldungen. 3. Neu starten: `sudo systemctl restart songsetcentral` oder `docker compose restart` |
| Nach einem Update geht etwas nicht | `rollback` |
| Etwas Wichtiges wurde gelöscht | Zuerst in der App in den Papierkorb sehen: 30 Tage lang holt „Wiederherstellen“ es zurück |
| Es ist nicht im Papierkorb | [Sicherung zurückspielen](#sicherung-zurückspielen) |
| Der Computer ist kaputt oder weg | [Neu anfangen mit der Kopie](#der-computer-ist-weg) |
| „Datenbankdatei beschädigt“ oder Noten öffnen sich nicht | [Daten prüfen](#daten-prüfen) |
| Die Platte ist voll | [Platz schaffen](#die-platte-ist-voll) |
| Jemand Fremdes kennt ein Passwort | [Konto absichern](#ein-passwort-ist-bekannt-geworden) |

## Sicherung zurückspielen

1. `backups` zeigt alle Sicherungen, auch die in der zweiten Kopie.
2. `backup vorher` hebt den jetzigen Stand auf, auch wenn er kaputt ist.
3. `restore NAME`. Die Zentrale startet danach neu.

Alles, was nach der Sicherung geändert wurde, fehlt dann in der Zentrale. Die Geräte holen den Stand der Zentrale neu; Änderungen,
die ein Gerät noch nicht gesendet hatte, gehen nicht verloren.

## Der Computer ist weg

Du brauchst die zweite Kopie und ihren [Schlüssel](betrieb.de.md#sicherungen).

1. Auf einem neuen Computer [installieren](installation.de.md), nicht einrichten.
2. Die Einstellungen `SSC_BACKUP_DIR` oder `SSC_BACKUP_S3_…` wie vorher eintragen und neu starten.
3. `backup-key set SCHLÜSSEL`
4. `backups` zeigt die Kopien, `restore NAME` holt die neueste.
5. Die Adresse auf den neuen Computer zeigen lassen, dann `diagnose`.

Hast du nur die Datei `….zip.ssc`: Lege sie in einen Ordner, trage ihn als `SSC_BACKUP_DIR` ein und mache bei Schritt 3 weiter.

**Keine Sicherung?** Dann sind die Noten noch auf den Geräten. Richte eine neue Zentrale ein, und die Person mit den meisten Stücken
gibt sie einer Gruppe neu frei. Entfernt vorher nichts aus der App.

## Daten prüfen

`check` sieht nach, ob die Datenbank unbeschädigt ist, ob Verweise stimmen und ob jede Datei noch genau so ist, wie sie
hochgeladen wurde. Es ändert nichts.

`check repair` legt zuerst eine Sicherung an und behebt dann, was sich ohne Verlust beheben lässt: Dateien, die zu nichts gehören,
Verweise ins Leere und beschädigte Dateien, von denen es eine zweite, heile gibt. Was übrig bleibt, steht in der Meldung: Lade diese
Noten neu hoch oder spiele eine Sicherung zurück. Beschädigte Dateien deuten auf eine sterbende Festplatte hin.

## Die Platte ist voll

Solange nichts mehr passt, nimmt die Zentrale keine Änderungen an; Lesen geht weiter, und nichts geht kaputt. Die Geräte behalten
ihre Änderungen und senden sie später.

1. Alte Sicherungen löschen, die du nicht brauchst (Ordner `backups`), aber nie die einzige.
2. In der App den Papierkorb leeren.
3. `SSC_BACKUP_KEEP` verringern oder eine größere Platte nehmen.

## Ein Passwort ist bekannt geworden

- **Ein Mitglied:** auf `/account` das Passwort ändern. Das meldet alle anderen Geräte ab.
- **Ein Admin:** ebenso, danach unter „Protokoll“ nachsehen, was geändert wurde, und fremde Einladungen widerrufen.
- **Der Betreiberzugang:** neues Passwort setzen wie beim [Anlegen](betrieb.de.md#betreiberseite). Prüfe unter `/_/`, ob es
  fremde Zugänge gibt.
- **Der Schlüssel der Sicherungen:** die Datei `backup.key` im Ordner `keys` umbenennen und neu starten. Die nächste Kopie bekommt
  einen neuen Schlüssel. Alte Kopien brauchen weiter den alten; lösche sie, sobald es genug neue gibt.

Sind dabei Daten von Mitgliedern in fremde Hände gekommen, musst du das eventuell binnen 72 Stunden der Datenschutzbehörde melden.

## Wie die Kopien verschlüsselt sind

Für Fachleute, falls es dieses Programm einmal nicht mehr gibt. Die Datei beginnt mit der Zeile
`SSCBACKUP1 <Salz> <Stückgröße>`. Jede weitere Zeile ist ein Stück in Base64: 12 Byte Nonce, Inhalt, 16 Byte Prüfwert, AES-256-GCM.
Der Schlüssel eines Stücks ist HMAC-SHA256 mit dem Sicherungsschlüssel (Großbuchstaben und Ziffern, ohne Striche) über den Text
`SSCBACKUP1:<Salz>:<Nummer ab 0>:<more oder last>`, von jedem der 32 Bytes das oberste Bit gelöscht. Aneinandergehängt ergeben die
Stücke eine normale ZIP-Datei mit `data.db` (SQLite) und dem Ordner `storage`.
