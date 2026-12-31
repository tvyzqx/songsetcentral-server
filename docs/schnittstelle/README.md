# Schnittstelle der Zentrale / The server's interface

Erzeugt mit `make api-docs` aus dem laufenden Server, nicht von Hand ändern. Der Test `api_description_test.dart` vergleicht
beides. Für Werkzeuge: [`openapi.json`](openapi.json). Alle Regeln im Wortlaut: [`rules.txt`](../../server/test/golden/rules.txt).

Generated from the running server with `make api-docs`; do not edit. A test compares both.

- Anmelden / sign in: `POST /api/collections/users/auth-with-password` mit `identity`, `password`; das `token` kommt danach in die Kopfzeile `Authorization`.
- Abgleich / sync: `GET /api/collections/<name>/records?sort=revision&filter=revision>N` liefert alles, was nach Stand N geändert wurde. Gelöschtes bleibt mit `deleted` sichtbar.
- Ändern / change: `revision` mitschicken, auf der die Änderung beruht. `409` nennt die Felder, die inzwischen jemand anderes geändert hat.
- Fehler / errors: `{status, message, data: {feld: {code, message}}}`.

## Eigene Adressen / Own routes

| | Adresse | Wer | Was |
|---|---|---|---|
| GET | `/api/ssc/config` | alle / everybody | Facts about the server the app needs before signing in: version, registration, links. |
| POST | `/api/ssc/setup` | alle / everybody | Sets up an empty server, once, with the one-time code from its log. |
| GET | `/api/ssc/legal` | alle / everybody | Legal notice, privacy policy and terms of use of whoever runs the server: address, version and, where written on the server, the texts. |
| GET | `/api/ssc/legal/terms` | angemeldet / signed in | The version of the terms of use and whether the person agreed to it. |
| POST | `/api/ssc/legal/terms` | angemeldet / signed in | Agrees to the version of the terms the person has read; 409 when it has changed. |
| POST | `/api/ssc/content-reports` | angemeldet / signed in | Reports a song, a recording or a post the person sees to whoever runs the server. |
| GET | `/api/ssc/operator/reports` | Betreiber / operator | What was reported, the open ones first. |
| GET | `/api/ssc/operator/terms` | Betreiber / operator | Who agreed to the terms, when and how, and the wording of every version agreed to (`search`). |
| GET | `/api/ssc/private-library` | angemeldet / signed in | Whether the person may have a private library, and theirs: organization, group, space, and until when it can still be read. |
| POST | `/api/ssc/private-library` | angemeldet / signed in | Starts the person's private library, or answers with the one that is there. |
| DELETE | `/api/ssc/private-library` | angemeldet / signed in | Deletes the person's private library from the server for good. |
| GET | `/api/ssc/guest-sets/{id}` | angemeldet / signed in | Whether the group `id` may show sets to guests, and what it shows right now; for those who plan its sets. |
| POST | `/api/ssc/guest-sets` | angemeldet / signed in | Shows a set to guests without an account for `hours` 1–24 (6). `songs` are the entries of the set with their texts: `{item, title, artist, sections: [{kind, label, lines: [[[chord, text]]]}]}`. A former release of the group ends. The address is in the answer once. |
| PATCH | `/api/ssc/guest-sets/{id}` | angemeldet / signed in | Other songs, chords or hours from now; only for whoever released the set. |
| DELETE | `/api/ssc/guest-sets/{id}` | angemeldet / signed in | Ends the release at once; for those who plan the sets of the group. |
| GET | `/api/ssc/guest-set` | alle / everybody | For guests: the texts of a released set and where its leader is, with the secret of the address in the header `X-SSC-Guest`. Without the texts when `v` is the present `version`. |
| POST | `/api/ssc/invites` | angemeldet / signed in | Creates an invitation link (organization admins; group leaders for their group). `days` 1–90 (7), `max_uses` 1–1000 (no limit). |
| GET | `/api/ssc/invites/{id}/link` | angemeldet / signed in | Shows an active link again to those who manage it. |
| GET | `/api/ssc/invites/{token}` | alle / everybody | Whom an invitation leads to, and its state: valid, expired, revoked, used. |
| POST | `/api/ssc/invites/{token}/redeem` | angemeldet / signed in | Joins with an invitation. |
| GET | `/api/ssc/lineup` | angemeldet / signed in | People who can be put into the lineup of a set. |
| GET | `/api/ssc/lineup/{set}/emails` | angemeldet / signed in | Mail addresses of the lineup, for those who plan the set. |
| POST | `/api/ssc/organizations/{id}/people/{user}/name` | angemeldet / signed in | An admin corrects the name of a member. |
| GET | `/api/ssc/organizations/{id}/storage` | angemeldet / signed in | Used storage and limit, for those who upload. |
| GET | `/api/ssc/organizations/{id}/storage/groups` | angemeldet / signed in | Used storage by group, for admins. |
| GET | `/api/ssc/organizations/{id}/personal-storage` | angemeldet / signed in | Storage of the person’s own PDFs. |
| POST | `/api/ssc/organization-requests` | alle / everybody | Asks the operator for a new organization, if the server takes requests. |
| GET | `/api/ssc/organization-requests/mine` | angemeldet / signed in | The person’s own request. |
| DELETE | `/api/ssc/organization-requests/mine` | angemeldet / signed in | Withdraws it. |
| POST | `/api/ssc/organization-requests/sweep` | Betreiber / operator | Removes old requests now. |
| GET | `/api/ssc/calendar-link` | angemeldet / signed in | Whether the person has an address for calendar apps, and since when. |
| POST | `/api/ssc/calendar-link` | angemeldet / signed in | Creates the address for calendar apps; an earlier one stops working. It is in the answer once. |
| DELETE | `/api/ssc/calendar-link` | angemeldet / signed in | Ends the address. |
| GET | `/calendar/{file}` | alle / everybody | The person’s dates as an iCalendar file; whoever knows the address can read it. |
| GET | `/api/ssc/account/data` | angemeldet / signed in | Everything the server knows about the person, with the addresses of their own files. |
| POST | `/api/ssc/account/sign-out-everywhere` | angemeldet / signed in | Ends every session of the person, this one too. |
| POST | `/api/ssc/read-keys` | angemeldet / signed in | Creates a read-only key for a group’s website (leaders, after an admin set `organizations.read_keys`). The key is in the answer once. |
| POST | `/api/ssc/read-keys/{id}/revoke` | angemeldet / signed in | Ends a key for good. |
| GET | `/api/ssc/read/{what}` | alle / everybody | `events`, `setlists` or `songs` of a group as JSON, with a key in the header `X-SSC-Key`. At most 60 requests a minute per key. |
| GET | `/api/ssc/operator/status` | Betreiber / operator | Version, disk space, backups, mail, errors, missing legal texts and the number of open reports; no names or contents. |
| GET | `/api/ssc/operator/organizations` | Betreiber / operator | All organizations with their admins, numbers and space, open links for new ones, and the rules. No private libraries. |
| GET | `/api/ssc/operator/organizations/{id}` | Betreiber / operator | One organization with its groups and people and their roles; no titles or contents. |
| GET | `/api/ssc/operator/accounts` | Betreiber / operator | Accounts with their organizations and roles, 50 a page (`search`, `page`). |
| POST | `/api/ssc/operator/{action}` | Betreiber / operator | `backup`, `trial-restore`, `diagnose`, `test-mail`, `mail-settings` (`host`, `port`, `username`, `password`, `from`; saved once a test mail went out; `enabled` false takes the mailbox away), `email-confirmation` (`mode` auto or off), `private-libraries` (`mode` off, on or organizations; `limit_mb` per person; `delete_now` with `confirm`: "delete" removes those no longer allowed), `guest-sets` or `copies` (`mode` as well), `legal` (`kind` imprint, privacy or terms, with the texts `de` and `en`; empty ones take them away), `report` (`id`, `decision` block, restore, delete or close, `note`), `organization-create` (`name`, `email` of an account that becomes its admin; without it the answer is a link), `organization-save` (`id`, and what changes: `name`, `limit_mb`, `copies`, `private_libraries`, `guest_sets`), `organization-role` (`id`, `user` or `email`, `role` admin, librarian, member or remove), `organization-close`, `organization-restore`, `organization-purge` (`confirm`: its name), `organization-invitation` (`id`, `revoke`) or `password-link` (`id`). |
| POST | `/api/ssc/diagnose/echo` | alle / everybody | Only for the running check itself; 404 for everybody else. |
| POST | `/api/ssc/trash/purge` | Betreiber / operator | Empties the trash now, or one deleted group or closed organization. |
| GET | `/invite/{token}` | alle / everybody | Page of an invitation link. |
| GET | `/reset-password/{token}` | alle / everybody | Page to choose a new password. |
| POST | `/reset-password/{token}` | alle / everybody | Saves it. |
| GET | `/confirm-email/{token}` | alle / everybody | Page to confirm a mail address. |
| POST | `/confirm-email/{token}` | alle / everybody | Confirms it. |
| GET | `/organization-request/{token}` | alle / everybody | Page on which the operator decides about a request. |
| POST | `/organization-request/{token}` | alle / everybody | The decision. |
| GET | `/account` | alle / everybody | Page for one’s own account and the administration of groups. |
| GET | `/operator` | alle / everybody | Page for the operator. |
| GET | `/setlist` | alle / everybody | Page for guests who sing along; the secret is after `#`. |
| GET | `/legal/{kind}` | alle / everybody | Page with the legal notice, privacy policy or terms of use of the operator (`imprint`, `privacy`, `terms`). |
| GET | `/pages/{file}` | alle / everybody | Files of these pages. |
| GET | `/setup` | alle / everybody | Page to set up an empty server. |
| GET | `/setup/{file}` | alle / everybody | Files of this page. |
| GET | `/.well-known/assetlinks.json` | alle / everybody | Links open the Android app. |
| GET | `/.well-known/apple-app-site-association` | alle / everybody | Links open the iOS app. |

## Sammlungen / Collections

„–“: nur der Betreiber. Wer genau, entscheiden die Regeln und die Prüfungen in `server/pb_hooks`.
"–": the operator only. The rules and the checks in `server/pb_hooks` decide who exactly.

| Sammlung | Lesen | Anlegen | Ändern | Löschen | Felder |
|---|---|---|---|---|---|
| `annotations` | ja | ja | ja | – | id, user, song, attachment, data, revision, updated_by, deleted, created, updated |
| `attachments` | ja | ja | ja | – | id, organization, song, name, file, pages, size_bytes, revision, updated_by, deleted, created, updated, deleted_at, purged, kind, sha256 |
| `audit_log` | ja | – | – | – | id, organization, action, actor, actor_name, person, person_name, band_name, details, created |
| `bands` | ja | ja | ja | ja | id, name, revision, updated_by, deleted, created, updated, organization, deleted_at, purged, stale_after_months, kind, version_policy, leave_copies, share_notice |
| `calendar_links` | – | – | – | – | id, user, lang, created, updated |
| `contacts` | ja | ja | ja | – | id, organization, first_name, last_name, nickname, linked_user, created_by, revision, updated_by, deleted, deleted_at, created, updated |
| `content_reports` | – | – | – | – | id, collection, record, organization, band, title, reporter, reason, comment, status, hidden, note, decided_at, created |
| `event_replies` | ja | ja | ja | – | id, band, user, event, rehearsal, status, note, revision, updated_by, deleted, created, updated |
| `events` | ja | ja | ja | – | id, band, title, type, starts_at, ends_at, location, meeting_point, contact, clothing, equipment, travel, parking, catering, notes, revision, updated_by, deleted, created, updated, deleted_at, purged, cast |
| `group_marks` | ja | ja | ja | – | id, band, song, attachment, data, revision, updated_by, deleted, created, updated |
| `guest_sets` | – | – | – | – | id, band, set, created_by, chords, until, created, updated |
| `invites` | ja | – | ja | – | id, organization, expires, revoked, created_by, created, updated, founder_name, used_by, band, contact, max_uses, uses |
| `memberships` | ja | ja | ja | – | id, user, band, role, revision, updated_by, deleted, created, updated |
| `org_memberships` | ja | – | ja | – | id, user, organization, role, revision, updated_by, deleted, created, updated, invite |
| `org_requests` | – | – | – | – | id, name, note, user, requester_name, email, locale, status, reason, token_hash, requested_at, decided_at, created, updated |
| `organizations` | ja | ja | ja | ja | id, name, revision, updated_by, deleted, created, updated, deleted_at, purged, storage_limit_mb, read_keys, private_libraries, personal, owner, private_until, guest_sets, copies |
| `overlays` | ja | ja | ja | – | id, user, song, data, revision, updated_by, deleted, created, updated, midi, midi_programs |
| `personal_attachments` | ja | ja | ja | – | id, user, song, organization, name, file, pages, size_bytes, revision, updated_by, deleted, deleted_at, purged, created, updated |
| `poll_answers` | ja | ja | ja | – | id, band, user, poll, answers, revision, updated_by, deleted, created, updated |
| `polls` | ja | ja | ja | – | id, band, title, options, closed, revision, updated_by, deleted, created, updated, deleted_at, purged |
| `post_reads` | ja | ja | ja | – | id, band, user, post, status, revision, updated_by, deleted, created, updated |
| `posts` | ja | ja | ja | – | id, band, title, body, pinned, posted_at, created_by, revision, updated_by, deleted, created, updated, deleted_at, purged |
| `read_keys` | ja | – | – | – | id, band, name, scopes, created_by, expires, revoked, last_used, created |
| `rehearsals` | ja | ja | ja | – | id, band, title, starts_at, event, agenda, goals, follow_up, tasks, revision, updated_by, deleted, created, updated, deleted_at, purged, plan |
| `setlists` | ja | ja | ja | – | id, band, name, gig_date, venue, items, revision, updated_by, deleted, created, updated, deleted_at, purged, origin, lineup, lineup_custom, lineup_contacts, extra_dates, archived, event, template, cast |
| `song_media` | ja | ja | ja | – | id, organization, band, song, kind, name, url, file, size_bytes, sha256, created_by, revision, updated_by, deleted, created, updated, deleted_at, purged |
| `song_reports` | ja | ja | ja | – | id, song, organization, author, category, comment, location, screenshot, status, resolution, resolved_by, resolved_at, revision, updated_by, deleted, purged, created, updated, screenshot_bytes |
| `song_shares` | ja | ja | ja | – | id, organization, song, band, all_groups, revision, updated_by, deleted, created, updated |
| `song_version_history` | ja | – | – | – | id, version, revision, data, changed_by, created |
| `song_versions` | ja | ja | ja | – | id, band, song, name, song_key, transpose, tempo, time_signature, style, sequence, sequence_base, notes, chordpro, score_file, edit_policy, is_default, created_by, revision, updated_by, deleted, created, updated, deleted_at, purged, joined, in_set, capo |
| `songs` | ja | ja | ja | – | id, organization, title, chordpro, revision, updated_by, deleted, created, updated, created_by, deleted_at, purged, work_id, language, content_revision, review_state, review_reason, reviewed_by, reviewed_at, version_label, meta |
| `stage_sessions` | ja | ja | ja | – | id, band, leader, song, set, item, place, active, step, created, updated |
| `terms_acceptances` | – | – | – | – | id, user, version, created, way |
| `terms_versions` | – | – | – | – | id, version, de, en, url, created |
| `user_settings` | ja | ja | ja | – | id, user, data, revision, updated_by, deleted, created, updated |
| `users` | ja | ja | ja | ja | id, email, emailVisibility, verified, name, created, updated, first_name, last_name, nickname |
| `version_files` | ja | ja | – | – | id, organization, song, version, file, size_bytes, sha256, created_by, deleted, purged, created, updated |
