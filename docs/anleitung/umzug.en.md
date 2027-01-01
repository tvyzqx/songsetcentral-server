# Moving

[Auf Deutsch](umzug.de.md) · [En español](umzug.es.md) · [En français](umzug.fr.md) · [In italiano](umzug.it.md) · [Installation](installation.en.md) · [Running it](betrieb.en.md) · [Emergency](notfall.en.md)

| What moves? | Way |
|---|---|
| The whole server to a new computer | [Take a backup along](#the-whole-server) |
| Only one club, school or band to another server | [Take over an organization](#a-single-organization) |

How commands start for you is in the [table about running it](betrieb.en.md).

## The whole server

Accounts, passwords, groups, scores and dates move along.

1. **Old:** `backup move`. Then stop the old server, so nobody changes anything any more.
2. Copy the file `move.zip` from the folder `backups` to the new computer. It is not encrypted and contains everything.
3. **New:** [install](installation.en.md), but **do not set it up**.
4. **New:** `restore move.zip`, with the path of the file. Mac and Windows: put the file into the folder `backups`, then `restore move`.
5. Point the address to the new computer (domain or router). If it is new: `address https://new-address`.
6. Run `diagnose` and look in the app whether everything is there.

If the address stays the same, the others notice nothing; their devices fetch the data once more with the next sync. If it is new,
everybody connects their app once more with the new address and the same account.

**If you set up a second copy**, you do not need steps 1 and 2: enter the same `SSC_BACKUP_…` settings on the new computer, take over
the key (`backup-key set KEY`), look with `backups` and restore with `restore NAME`.

The folder `keys` does not move along. So old invitation links cannot be shown again; those already sent stay valid.

## A single organization

The operators of both servers do this together. Both should have the same version.

1. **Old:** `org-export "Name of the organization"`. The message names the file. With `without-private` at the end, the members'
   personal notes and PDF files stay behind.
2. Hand the file over safely. It contains all scores and the names and email addresses of the members, but no passwords.
3. **New:** `org-import /path/to/file.tar`. It works completely or not at all; what is there already is not touched.
4. All members connect their app with the new server. Whoever had no account there chooses a password with “Forgot password”.
   Without email, the operator makes the link: `password-link ADDRESS`.
5. Only when everything is there: close the organization on the old server.

If an address already has an account that nobody ever confirmed, the import stops and names it. If you know that it is the same
person, repeat it with `link-accounts` at the end.

Not included: passwords, invitations, keys for websites and the log.

With Docker, exported files and backups are in the volume. This gets them out:
`docker compose cp songsetcentral:/songsetcentral/pb_data/backups/FILE .`
