# Emergency

[Auf Deutsch](notfall.de.md) · [En español](notfall.es.md) · [En français](notfall.fr.md) · [In italiano](notfall.it.md) · [Installation](installation.en.md) · [Running it](betrieb.en.md) · [Moving](umzug.en.md)

**Stay calm: every device has its own copy of the scores and keeps working without the server.** You can rehearse and perform while
you solve this. Leave the apps installed.

How commands start for you is in the [table about running it](betrieb.en.md).

| What is wrong? | Do this |
|---|---|
| Nobody reaches the server | 1. `diagnose`. 2. `logs` shows the latest messages. 3. Restart: `sudo systemctl restart songsetcentral` or `docker compose restart` |
| Something is broken after an update | `rollback` |
| Something important was deleted | Look in the trash in the app first: “Restore” brings it back for 30 days |
| It is not in the trash | [Restore a backup](#restoring-a-backup) |
| The computer is broken or gone | [Start again with the copy](#the-computer-is-gone) |
| “Database file damaged”, or scores do not open | [Check the data](#checking-the-data) |
| The disk is full | [Make room](#the-disk-is-full) |
| A stranger knows a password | [Secure the account](#a-password-became-known) |

## Restoring a backup

1. `backups` lists all backups, also those in the second copy.
2. `backup before` keeps the present state, even if it is broken.
3. `restore NAME`. The server starts again afterwards.

Everything that was changed after the backup is then missing on the server. The devices fetch the server's state again; changes a
device had not sent yet are not lost.

## The computer is gone

You need the second copy and its [key](betrieb.en.md#backups).

1. [Install](installation.en.md) on a new computer, do not set it up.
2. Enter the settings `SSC_BACKUP_DIR` or `SSC_BACKUP_S3_…` as before and restart.
3. `backup-key set KEY`
4. `backups` shows the copies, `restore NAME` fetches the newest.
5. Point the address to the new computer, then run `diagnose`.

If you only have the file `….zip.ssc`: put it into a folder, enter that as `SSC_BACKUP_DIR` and go on with step 3.

**No backup?** Then the scores are still on the devices. Set up a new server, and the person with the most songs shares them with a
group again. Remove nothing from the app before that.

## Checking the data

`check` looks whether the database is undamaged, whether references are right and whether every file is still exactly as it was
uploaded. It changes nothing.

`check repair` makes a backup first and then repairs what can be repaired without a loss: files that belong to nothing, references
that lead nowhere, and damaged files that exist a second time undamaged. The message says what is left: upload those scores again or
restore a backup. Damaged files are a sign of a dying disk.

## The disk is full

While nothing fits, the server takes no changes; reading goes on and nothing breaks. The devices keep their changes and send them
later.

1. Delete old backups you do not need (folder `backups`), but never the only one.
2. Empty the trash in the app.
3. Lower `SSC_BACKUP_KEEP` or use a larger disk.

## A password became known

- **A member:** change the password at `/account`. That signs out all other devices.
- **An admin:** the same, then look under “Log” what was changed, and revoke invitations you do not know.
- **The operator's access:** set a new password the way you [created it](betrieb.en.md#the-operators-page). Look at `/_/` whether there
  are accesses you do not know.
- **The key of the backups:** rename the file `backup.key` in the folder `keys` and restart. The next copy gets a new key. Old copies
  still need the old one; delete them once there are enough new ones.

If members' data got into the wrong hands, you may have to report it to the data protection authority within 72 hours.

## How the copies are encrypted

For experts, in case this program is gone one day. The file starts with the line `SSCBACKUP1 <salt> <piece size>`. Every further line
is one piece in Base64: 12 bytes nonce, content, 16 bytes tag, AES-256-GCM. The key of a piece is HMAC-SHA256 with the backup key
(capitals and digits, without dashes) over the text `SSCBACKUP1:<salt>:<number from 0>:<more or last>`, with the top bit of each of
the 32 bytes cleared. Put together, the pieces are a normal ZIP file with `data.db` (SQLite) and the folder `storage`.
