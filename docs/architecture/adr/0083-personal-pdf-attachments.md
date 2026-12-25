# ADR-0083: Personal PDF attachments that only their owner sees

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

At a band rehearsal the question came up whether a band member can keep **their
own PDF for a song** that **only they see**. Examples: their own part, sheet music
with their own notes, a version written out by hand and scanned, or the band's PDF
reworked in another app.

What exists today does not cover this:

- **PDF attachments belong to the band** (ADR-0009). Every member sees every
  attachment of a song, and every device downloads it. Only librarians, and band
  leaders for their own songs, may add attachments (ADR-0023). A member cannot
  attach anything, and anything attached is seen by everyone.
- **Personal freehand annotations** (ADR-0032) are private and synced with the
  account. They only draw on a PDF that is already attached, though, and do not
  bring the person's own file.
- **The local library "On this device"** (ADR-0005, ADR-0054) keeps a PDF private,
  but only as a separate song on one device. That song is not in the band's sets,
  not on the person's other devices and not on the web.

Forces:

- **Permissions on the server** (owner rule #632, ADR-0023). Anyone can call the
  PocketBase API directly, so "only the owner sees it" must be a server rule with
  API tests, not a client filter. Protected files are served only with a file
  token and only when the record's `viewRule` lets the caller see the record.
- **Personal data is private.** Overlays, annotations and settings are private per
  user (ADR-0020, ADR-0027, ADR-0032). Organization admins do not see them, and
  they are left out of the organization backup.
- **Offline-first** (ADR-0001). The personal PDF must be on the owner's devices
  before the gig. A set with a personal PDF as its live view is only "offline
  ready" when that file is there.
- **Storage on the server is limited per organization** (ADR-0070: 25 MB by
  default, 1 MB per file). If personal PDFs counted toward that limit without a
  cap of their own, a single member could fill the organization's storage, and
  librarians could no longer upload band PDFs.
- **One live view per song and person** (ADR-0006, ADR-0009). The personal overlay
  already stores which view live mode shows (`live_view`: ChordPro or an
  attachment ID), and whether the white margin of a PDF is cut off (`crop_pdf`).

## Decision

### 1. What a personal PDF is

A **personal PDF** is a PDF attachment of a band song that has an **owner**. Only
its owner sees it. It is not part of the band's song.

- **Who may add one:** every person who can see the song in an organization:
  members of any role, librarians, band leaders, organization admins, and
  **substitutes** (ADR-0061) for the songs of the sets they play in.
- **Who sees it:** only the owner, on all their devices and on the web. Organization
  admins do not see it either, as with overlays and annotations.
- **PDF only.** Images for `{image}` (ADR-0012) are named in the shared ChordPro
  text, so a personal image would make no sense.
- **Same limits as band PDFs:** at most 1 MB per file (ADR-0070), checked before the
  upload. At most **5** personal PDFs per person and song.
- **Not in the local library.** Everything there is already on one device only;
  its PDFs stay ordinary attachments.

### 2. Server model: an own collection

The server gets a new collection **`personal_attachments`**:

| Field | Meaning |
|---|---|
| `user` | Owner (relation to `users`) |
| `song` | The song (relation to `songs`) |
| `organization` | Redundant, for the rules and the storage count, like `attachments` |
| `name` | Name shown to the owner, e.g. "My part" |
| `file` | The PDF (protected file field, at most 1 MB, `application/pdf` only) |
| `pages`, `size_bytes` | As in `attachments`; `size_bytes` is set by the server (ADR-0070) |
| `revision`, `deleted`, `deleted_at`, `purged` | Sync and trash, as in `attachments` (ADR-0004, ADR-0043) |

Rules (deny by default; the pattern of `annotations`, ADR-0032):

- **list/view:** `user = @request.auth.id`, and the caller can still see the song in
  the organization. Nobody else, organization admins included.
- **create:** as list/view, plus `@request.body.user = @request.auth.id` and
  `song.organization = organization`.
- **update:** as list/view; `user`, `song`, `organization` and `file` cannot change
  (files are immutable, ADR-0009). Allowed changes: `name`, `deleted`.
- **delete:** `null` (soft delete and the trash, as for band attachments).

The rules of `attachments` **stay as they are**. Every permission is tested through
the API in `server/`, and ADR-0023's matrix gets a row "own personal PDF".

### 3. Storage

Personal PDFs **count toward the organization's limit** (ADR-0070), because they
use the organization's server. To protect the band's PDFs, each person also gets
a **limit of their own** of **5 MB of personal PDFs per organization**
(`SETDING_PERSONAL_STORAGE_LIMIT_MB`, `off` for none). The create hook checks both
limits atomically and refuses with HTTP 400 `storage_limit_reached` (organization)
or `personal_storage_limit_reached` (person). The storage view shows the person's
own use next to the organization's.

### 4. Client and sync

- **Local storage:** personal PDFs go into the local `attachments` table with a new
  column **`owner_id`** (null = band attachment). The PDF viewer, live mode, margin
  crop (`crop_pdf`) and annotations (ADR-0032, anchored to the attachment ID) work
  for them without changes.
- **Sync:** pulled and pushed like the person's overlays: per organization, only
  their own records, uploaded once (immutable) and downloaded to all the person's
  native devices in the same sync run. The web client loads them on demand like band
  PDFs (ADR-0018). A refused upload is marked "Only on this device" (ADR-0009,
  #1225), with the new refusal reason `personal_storage_limit_reached`.
- **Several accounts on one device** (ADR-0078): personal PDFs are stored per
  account and shown only to their owner, like overlays.

### 5. In the app

- **Attachments of a song:** a section **"My PDFs"** below the band's attachments,
  with a lock icon and the hint "Only you see these". *Add my PDF* is offered to
  everyone who sees the song. Band attachments stay librarians' business.
- **Live view:** the existing choice of the live view (`live_view` in the personal
  overlay) also lists the person's own PDFs. A personal PDF as live view is the
  natural use. If it is deleted or gone, live mode falls back to ChordPro, as for a
  deleted band attachment (ADR-0020).
- **Offline ready:** a set counts the person's own PDFs that are the live view of
  one of its songs; other personal PDFs do not keep a set from being ready.
- **Song list:** the attachment icon also counts the person's own PDFs. Others never
  learn that they exist.

### 6. Lifecycle

- **Song deleted:** its personal PDFs go to the trash with it and come back with it
  (ADR-0043). When the song is purged, the server purges them too.
- **Personal PDF deleted:** soft delete with *Undo* (ADR-0009); the server purges
  the file after 30 days. A single deleted one can be purged at once (ADR-0070).
- **Leaving the organization:** songs belong to the organization (ADR-0017), so
  leaving one band changes nothing as long as the person stays in the organization.
  When they leave the organization (or are removed), the records stay on the server
  but are no longer visible to them (the rule requires that they can see the song). They
  are removed from the device like a song the person no longer sees. The server
  **purges them 30 days** after the person last could see the song; if the person
  comes back within that time, they return.
- **Account deleted** (ADR-0052): their personal PDFs are deleted with their
  overlays and annotations.

### 7. Backups and exports

- **Organization backup** (ADR-0043, by organization admins and librarians): does
  **not** include personal PDFs.
- **Full backup** in the settings: includes the person's **own** personal PDFs,
  with their adjustments of the other organizations, and restores them only on
  request.
- **Set and song archives:** the export dialog offers **Include my PDFs**, off by
  default, so personal PDFs are never passed on by accident. Imported, they become
  ordinary attachments of the receiving library.
- **Saving a file** from its menu (ADR-0009) works as for band PDFs.
- **Song PDF** (ADR-0074) prints the ChordPro text and does not touch attachments.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Own collection `personal_attachments`** (chosen) | The rules of `attachments` stay untouched and simple; "only the owner" is one clear rule, as for `annotations`; own storage count; a mistake cannot leak band rules into personal data and vice versa | A second collection to sync, trash and purge; some server code duplicated |
| Owner field on `attachments` (`owner`, empty = band) | One collection, one sync path | Every rule of `attachments` (list, view, create, update) needs an `owner = "" \|\| owner = @request.auth.id` branch; a wrong branch shows private files to the band or lets members change band PDFs; organization backups and the storage count must filter by owner everywhere |
| Personal copy of the song in the local library | Exists today | One device only, not in the band's sets, separate from band corrections (ADR-0006) |
| Only annotations on the band PDF (ADR-0032) | Exists today | Does not cover the person's own file; needs a band PDF first, which only librarians can add |
| Personal PDFs only on the device (never synced) | No server work, no storage | Lost with the tablet, not on other devices or the web; against the overlay model of ADR-0020 |
| A visibility choice per attachment (band / only me / selected people) | Flexible | Much larger rule and UI surface; sharing with selected people is a band decision and belongs to the librarians |

## Consequences

- Server: migration for `personal_attachments` with rules, file field and indexes;
  create hook with both storage limits; purge with the trash; deletion with the
  account; API tests for every permission (owner, other member, organization admin,
  librarian, after leaving the band). ADR-0023's matrix and ADR-0070 get a row each.
- Client: local schema with `owner_id` on `attachments`; sync of the new collection;
  a section "My PDFs" in the song's attachments; the live view choice lists them;
  full backup format gains personal PDFs (format version stays compatible: a new
  optional part of the manifest).
- Website: the attachments page in all languages with a screenshot of "My PDFs"
  (ADR-0030).
- Storage on the server grows; the per-person limit keeps it bounded.

## Decision log

- 2026-12-10: Proposed (#1709), after the question from a band rehearsal.
- 2026-12-10: Accepted by the owner, with these answers to the open points:
  - **Substitutes** may add personal PDFs to the songs of the sets they play in.
  - **Limits** as proposed: at most 5 personal PDFs per person and song, 5 MB per
    person and organization, and they also count toward the organization's limit.
  - **Leaving the organization:** the server purges the person's personal PDFs
    30 days after they last could see the song (leaving one band of the
    organization changes nothing, as its songs stay visible); they return if the person comes
    back within that time.
  - **Set and song archives:** the export dialog offers *Include my PDFs*, off by
    default.
  - **Order:** "My PDFs" stands below the band's attachments.
- 2026-12-10: Implementation planned in five issues: server collection, rules and
  storage limits #1724; server trash, purge and account deletion #1720; client
  storage and sync #1721; "My PDFs" and the live view #1722; full backup and export
  option #1723.
- 2026-12-10: Server part implemented (#1724): collection `personal_attachments` with the rules of §2 (the owner's organization membership is checked on the record's `organization`, which must be the song's), the file immutable and `size_bytes` set by the server, both storage limits in the create hook (`storage_limit_reached`, `personal_storage_limit_reached`), at most 5 non-deleted per person and song (`record_limit_reached`, `SETDING_MAX_PERSONAL_PDFS_PER_SONG`), and the route `GET /api/setding/organizations/{id}/personal-storage` for the person's own use. Users cannot set `purged` until the trash follows (#1720).
- 2026-12-10: Client storage and sync implemented (#1721): local column `attachments.owner_id` (schema 57, null = the song's); personal PDFs are pulled per organization with the attachments from the server's own collection, with a cursor per organization and account (`personal_attachments:<user>`), pushed and downloaded only by their owner's account, and shown only to it on a shared device. A refused upload is marked with the new reason `personalStorageFull`; a refused change is undone with the personal cursor. The sync removes the account's personal PDFs of organizations it left (they return with the person); removing an account's personal data removes them with their files. Until #1722 they appear among the song's attachments without a mark of their own; library backups, set and song archives and the library trash leave them out (#1723 adds the choice for one's own).
- 2026-12-10: Server trash, purge and account deletion implemented (#1720): the owner purges their own deleted personal PDFs (`purged` is taken only on a deleted record, clears the file and cannot be undone); the daily purge purges deleted ones after 30 days and those of a purged song with it (a song in the trash keeps them, so restoring it brings them back); personal PDFs of a person whose organization membership was deleted more than 30 days ago (its last change) are purged, and who comes back within the 30 days keeps them; purging a closed organization deletes them, and deleting an account deletes them with their files (cascade).
- 2026-12-10: App implemented (#1722): the section "My PDFs" below the band's attachments (lock, hint, limits and own storage before a file is picked, *Add my PDF* for everyone in the organization, `LibraryView.canAddPersonalPdfs`); the owner renames, saves and deletes them with *Undo*, and restores or purges deleted ones at the song (the library trash stays the band's). They are choices of the live view like band PDFs; offline ready counts only the one chosen for live mode; the organization screen shows the person's own storage (`GET …/personal-storage`) next to the organization's.
- 2026-12-10: Backups and archives implemented (#1723): the backup of an organization never holds personal PDFs; the full backup holds the person's own as the optional manifest part `personalPdfs` (files under `personal-pdfs/`; older archives without it stay readable) and restores them on request to the songs on the device, as new personal PDFs of the signed-in person (same name and size, or over 5 per song, left out); set and song exports offer *My PDFs* with the attachments, off by default, for signed-in people with songs of an organization, and an import takes them as ordinary attachments.

## Open points

- None.
