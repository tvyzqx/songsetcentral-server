# Umziehen

[In English](umzug.en.md) · [En español](umzug.es.md) · [En français](umzug.fr.md) · [In italiano](umzug.it.md) · [Installation](installation.de.md) · [Betrieb](betrieb.de.md) · [Notfall](notfall.de.md)

| Was zieht um? | Weg |
|---|---|
| Die ganze Zentrale auf einen neuen Computer | [Sicherung mitnehmen](#die-ganze-zentrale) |
| Nur ein Verein, eine Schule, eine Band zu einer anderen Zentrale | [Organisation übernehmen](#eine-einzelne-organisation) |

Wie die Befehle bei dir beginnen, steht in der [Tabelle zum Betrieb](betrieb.de.md).

## Die ganze Zentrale

Konten, Passwörter, Gruppen, Noten und Termine ziehen mit um.

1. **Alt:** `backup umzug`. Danach die alte Zentrale beenden, damit niemand mehr etwas ändert.
2. Die Datei `umzug.zip` aus dem Ordner `backups` auf den neuen Computer kopieren. Sie ist nicht verschlüsselt und enthält alles.
3. **Neu:** [installieren](installation.de.md), aber **nicht einrichten**.
4. **Neu:** `restore umzug.zip`, mit dem Pfad zur Datei. Mac und Windows: die Datei in den Ordner `backups` legen, dann `restore umzug`.
5. Die Adresse auf den neuen Computer zeigen lassen (Domain oder Router). Ist sie neu: `address https://neue-adresse`.
6. `diagnose` starten und in der App prüfen, ob alles da ist.

Bleibt die Adresse gleich, merken die anderen nichts; ihre Geräte holen die Daten beim nächsten Abgleich einmal neu. Ist sie neu,
verbinden alle ihre App noch einmal mit der neuen Adresse und demselben Konto.

**Hast du eine zweite Kopie eingerichtet**, geht es ohne Schritt 1 und 2: am neuen Computer dieselben Einstellungen `SSC_BACKUP_…`
eintragen, den Schlüssel übernehmen (`backup-key set SCHLÜSSEL`), mit `backups` nachsehen und mit `restore NAME` zurückspielen.

Der Ordner `keys` zieht nicht mit um. Deshalb lassen sich alte Einladungslinks nicht noch einmal anzeigen; verschickte gelten weiter.

## Eine einzelne Organisation

Die Betreiber beider Zentralen machen das gemeinsam. Beide sollten dieselbe Version haben.

1. **Alt:** `org-export "Name der Organisation"`. Die Meldung nennt die Datei. Mit `without-private` am Ende bleiben die
   persönlichen Notizen und PDF-Dateien der Mitglieder zurück.
2. Die Datei sicher übergeben. Sie enthält alle Noten und die Namen und E-Mail-Adressen der Mitglieder, aber keine Passwörter.
3. **Neu:** `org-import /pfad/zur/datei.tar`. Es klappt ganz oder gar nicht; was dort schon ist, bleibt unberührt.
4. Alle Mitglieder verbinden ihre App mit der neuen Zentrale. Wer dort noch kein Konto hatte, legt sein Passwort mit „Passwort
   vergessen“ fest. Ohne E-Mail-Versand erzeugt der Betreiber den Link: `password-link ADRESSE`.
5. Erst wenn alles da ist: die Organisation in der alten Zentrale schließen.

Gibt es zu einer Adresse schon ein Konto, dessen Adresse nie bestätigt wurde, hält der Import an und nennt es. Weißt du, dass es
dieselbe Person ist, wiederhole ihn mit `link-accounts` am Ende.

Nicht dabei: Passwörter, Einladungen, Schlüssel für Webseiten und das Protokoll.

Bei Docker liegen exportierte Dateien und Sicherungen im Volume. So kommen sie heraus:
`docker compose cp songsetcentral:/songsetcentral/pb_data/backups/DATEI .`
