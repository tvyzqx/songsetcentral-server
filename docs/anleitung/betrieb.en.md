# Running the server

[Auf Deutsch](betrieb.de.md) · [En español](betrieb.es.md) · [En français](betrieb.fr.md) · [In italiano](betrieb.it.md) · [Installation](installation.en.md) · [Moving](umzug.en.md) · [Emergency](notfall.en.md)

Once it is set up, the server needs little: a look at the operator's page now and then, and an update.

Every command in this guide starts with what fits your installation:

| | Every command starts with | Example |
|---|---|---|
| Linux | `sudo songsetcentral` | `sudo songsetcentral diagnose` |
| Docker | `./zentrale.sh` (put the [file](../../install/zentrale.sh) next to the compose file) | `./zentrale.sh diagnose` |
| Mac | `"./Start Songvelope.command"` | `"./Start Songvelope.command" diagnose` |
| Windows | `"Start Songvelope.bat"` | `"Start Songvelope.bat" diagnose` |

## The operator's page

Open `https://your-address/operator`. There you manage the whole server:

| Section | What you can do |
|---|---|
| Overview | numbers, and what needs your attention |
| Organizations | create, rename, limit the space, change roles, close, restore, delete for good |
| Accounts | search, see who has which role where, a link for a new password |
| Rules | private libraries, Sing together, copying songs, confirming new accounts by email |
| Legal | legal notice, privacy policy and terms of use, with templates ([notes](rechtliches.en.md)); who agreed to which wording and when |
| Reports | block, restore or delete reported content |
| Operation | check, backups, disk space, email, errors |

You see names, email addresses, roles and numbers, but no song titles, texts, scores or dates; only for a report the
title reported. Private libraries appear only as a number. What you change in an organization is in its log as “Operator of the server”.

The access is separate from your Songvelope account. Create it once:

- Linux: `sudo songsetcentral admin YOUR@MAIL`
- Docker: `docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert YOUR@MAIL PASSWORD`

It also opens the administration of the database. Use a long password and keep it to yourself.

## Organizations

An organization is a club, a school or just a band. A server can have any number of them; they see nothing of each other.

- **Create:** enter a name and choose who runs it: somebody with an account on this server, or an invitation link. Whoever opens
  it becomes the admin. It works once and for 7 days.
- **Groups and people** are set up by the admins in the app, under “Groups” → name of the organization.
- **Closing** takes the access away from all members. For 30 days everything can be restored, then the server deletes it for good.
  **Delete for good now** needs the name of the organization. Accounts always stay.
- An organization always keeps at least one admin.

Whether everybody may create an account and an organization is decided by `SSC_REGISTRATION` (see the settings).

## Copying songs into one's own library

May members copy songs of their groups for themselves and keep them when they leave? Three levels decide, the upper one wins:

| Who | Choice |
|---|---|
| Operator, under “Rules” | organizations and groups decide (default), allowed everywhere, allowed nowhere |
| Organization, in the app under “Rules” | each group decides (default), allowed everywhere, allowed nowhere |
| Group, in its settings | yes, no, or by its kind: bands yes, others no. Leaders always may here |

“Nowhere” counts for leaders, too. The app sticks to this; older versions of the app only know the setting of the group. It
cannot be prevented technically: whoever sees a song can also export it.

## Private libraries

With one, a person syncs their own songs between their devices. Nobody else sees them, not even the admins of their
organizations. They are not encrypted: whoever runs the database can technically look inside.

On the operator's page you choose who may have one:

| Choice | What it does |
|---|---|
| Nobody (default) | no private libraries |
| Everybody with an account | everybody can turn it on for themselves |
| Each organization decides | the admins allow it for their members in the app, it is off at first. One organization that allows it is enough |

It is always the person who turns it on. You set the space per person, 1 GB by default.

When nobody allows it any more, the library can be read and synced to devices for 30 more days, then the server deletes it.
Everything stays on the devices. **Delete now** does not wait for that. Older backups of the server still contain the songs
until they are deleted themselves.

## Sing together

Leaders and planners can show a set to guests for at most 24 hours. Guests scan a QR code and read the lyrics in their browser,
without the app and without an account. Who may do that is up to you at `/operator`: nobody (default), everybody who plans sets, or
each organization decides. “Nobody” ends what is shown at the moment at once.

**For private occasions only.** Most lyrics are protected, and the switch gives nobody rights to them. Extend your privacy policy
before others use it. Guests have to reach the server: if it is only in your Wi-Fi, they need that Wi-Fi.

## Finding out what is wrong

**Check now** on the operator's page or the command `diagnose` looks at the address, https, proxy, large files, realtime,
email, write access, space and clock. Every finding says what to do.

![The check with three notes and their solutions](bilder/pruefung-en.png)

## Backups

Every night at 3 a backup is made, and the last 14 stay. **It is on the same computer.** So set up a second copy that is
somewhere else:

**A folder**, for example a mounted folder of a NAS or a USB disk:

```
SSC_BACKUP_DIR=/mnt/nas/songsetcentral
```

With Docker also turn on the line under `volumes` in the compose file. The server has to be able to write in the folder.
Linux: `sudo chown songsetcentral: FOLDER`, and the service needs permission for it:
`sudo systemctl edit songsetcentral`, with `[Service]` and `ReadWritePaths=FOLDER`.

**An online storage (S3)**, for example at Hetzner, Backblaze or on a second NAS:

```
SSC_BACKUP_S3_ENDPOINT=https://s3.example.org
SSC_BACKUP_S3_BUCKET=my-bucket
SSC_BACKUP_S3_KEY=…
SSC_BACKUP_S3_SECRET=…
```

Both together work, too. If a copy fails, the server tries again every hour and shows it on the operator's page.

**The key.** The copies are encrypted. The server makes the key with the first copy. Show it with `backup-key` and write it
down, best on paper or in a password manager. **Without it the copies are worthless, and it is not stored with them.**

**The trial.** Every Sunday the server restores the latest backup into an empty folder, from the second copy if there is one,
and checks everything. Right now: **Try a restore** or `trial-restore`.

![The backups on the operator's page](bilder/sicherungen-en.png)

## Updating and going back

| | New version | Back to the version before |
|---|---|---|
| Linux | `sudo songsetcentral update` | `sudo songsetcentral rollback` |
| Docker | `./zentrale.sh update` | `./zentrale.sh rollback` |
| Mac, Windows | download the new package, stop the old server, start the new one | restore the backup `before_update_…`, then start the old package |

Before every update the server makes a backup by itself. `rollback` takes the program and the data back to the state before the
update. **What was changed since then is missing on the server.** It stays in the backup `before_rollback_…`, and changes that
devices have not sent yet stay there.

## Accounts

- **Account page** for everybody: `https://your-address/account`. People change their password there, sign out all devices and
  download their data as a ZIP file.
- **Forgot the password, but no email:** `password-link ADDRESS` shows a link that is valid for 30 minutes. Give it only to this
  person.
- **Entering a mailbox:** `/operator` → Operation → Email. Your mail provider tells you the mail server, port, user name, password and
  sender. It is saved only if a test mail to you goes out. The page never shows the password again.
- **Confirming new accounts:** With a mailbox, new people get a link by email. On the page behind it they read your terms of use and
  agree; only then can they sign in. Existing accounts are not affected. If no email reaches somebody, `password-link ADDRESS` helps;
  the new password confirms the address, too. Apps older than 0.1.17 do not explain the wait for the email. To turn it off:
  `/operator` → Rules.
- **Testing email:** `test-mail YOUR@MAIL` or the button on the operator's page. If the mail server does not accept a message, the
  server keeps trying for a day.

## Administration of an organization

In the app, also in the browser, under “Groups” → name of the organization: groups, people and their roles, invitations, rules,
space, log, and closing the organization.

On the account page admins also see their organization, and group leaders their group:

- **Invitations** with an end and a maximum number: create, look up, revoke
- **Storage** by group
- **Log:** who changed roles, invited, removed or deleted. It is deleted after 90 days
- **Access for your own website:** see below

![The administration with invitations and log](bilder/verwaltung-en.png)

## Dates on your own website

An admin turns the access on, and a leader creates a key for dates, sets or song titles. The server never gives out texts,
scores, notes or names of people with it. Example:

```html
<ul id="dates"></ul>
<script>
  fetch("https://your-address/api/ssc/read/events", { headers: { "X-SSC-Key": "ssc_…" } })
    .then((r) => r.json())
    .then(({ items }) => {
      for (const t of items) {
        const li = document.createElement("li");
        li.textContent = new Date(t.starts_at).toLocaleString("en-GB") + " " + t.title + ", " + t.location;
        document.getElementById("dates").append(li);
      }
    });
</script>
```

The key is then in the source of your website. That is fine, because it only opens what could be on a poster as well. Revoke it
when you no longer want it.

## Saving space

Equal files take up space only once; the server sees to that every night (right now: `dedupe`). Deleted things stay in the trash
for 30 days.

## Settings for running the server

The [installation guide](installation.en.md#7-settings) says where they are.

| Setting | Meaning | Default |
|---|---|---|
| `SSC_BACKUP_DIR` | folder for the second copy | off |
| `SSC_BACKUP_S3_ENDPOINT`, `_BUCKET`, `_KEY`, `_SECRET`, `_REGION`, `_PREFIX` | online storage for the second copy | off |
| `SSC_BACKUP_COPY_KEEP` | copies kept per target | `30` |
| `SSC_BACKUP_ENCRYPT` | `off` turns off the encryption of the copies | `on` |
| `SSC_BACKUP_KEY` | your own key instead of the made one, at least 16 characters | is made |
| `SSC_BACKUP_TEST_CRON` | time of the trial, `off` turns it off | `41 4 * * 0` |
| `SSC_AUDIT_DAYS` | the log is kept this many days, `0` writes none | `90` |
| `SSC_LANG` | language of the commands: `de`, `en`, `es`, `fr` or `it` | the system's |
