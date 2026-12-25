# ADR-0081: Set planners see the sets of the other bands of their organization

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

A set is visible to its band, the organization's admins and the substitutes in its
lineup (ADR-0023, ADR-0061). Nobody else in the organization sees it.

Organizations with several bands plan together, though. A church with several
worship bands is the typical case. Whoever plans next Sunday's service wants to see:

- what the other bands played in the past weeks and months, and **how**: the order
  of the service with its markers (ADR-0047), the songs, their key, tempo and
  sequence;
- what the other bands plan for the coming weeks, so the same songs do not come
  up on two Sundays in a row.

What exists today does not answer this:

- The organization-wide play history (ADR-0046 v3) shows, per song, which bands
  played it, with the last date, key and count. By decision it returns **no set
  names and no set contents**, so the flow of a service cannot be seen.
- Organization admins see every set, but making a set planner an organization
  admin hands them the whole organization.
- Making a planner a set planner of every band also gives them **write** access to
  the other bands' sets.

Owner decisions (2026-12-09, #1674):

- People who may plan sets in a band (band leaders and set planners) see the sets
  of the organization's other bands **read-only**, synced and available offline.
- Only the **past 12 months and the upcoming sets** are shown.
- **Notes and the lineup** are not shown.

Forces:

- **Permissions on the server** (owner rule #632, ADR-0023): anyone can call the
  PocketBase API directly. A rule that is enforced only in the client is no rule.
- **PocketBase rules work per record, not per field.** If the `setlists` rules
  were widened, every field would go out with the record, including the lineup
  and the item notes.
- **Offline-first** (ADR-0001): planning happens at home, in the church office or
  in the rehearsal room, often without a reliable network.
- ADR-0061 has solved the same problem for substitutes. It uses a server route
  that computes what the caller may see from their own memberships, returns only
  the needed fields and is stored on the device. The rules of `setlists` stay per
  band.

## Decision

### 1. Who sees what

An **org set viewer** is a person who is a band leader (`memberships.role =
admin`) or a set planner (`planner`) of **at least one** non-deleted band of an
organization. For each such organization, they see the sets of the
organization's **other** bands: the bands they are not a member of. They see the
sets of their own bands as before.

A set is included when all of the following hold:

- it is not deleted, and its band is not deleted;
- it has a gig date, which lies **no more than 12 months before today** or
  **after today** (the upcoming sets). Sets without a gig date are drafts and
  are left out.

Organization admins already see every set and gain nothing. Librarians and band
members (role `member`) get no new right. A librarian who is also a set planner
of a band is an org set viewer through that band role.

### 2. Fields

The route returns per set:

- the set's ID, name, gig date and venue, and its band's ID and name;
- the items, in order:
  - **song items** with the song, the set-specific transposition and sequence,
    and the frozen `played` values (ADR-0046);
  - **markers** (ADR-0047) with icon and text, because they carry the flow of the
    service (welcome, reading, prayer, sermon). A marker's text is stored in the
    item's `note` and limited to 24 characters, so it is a label, not a note.

The route leaves out:

- the **notes** (`note`) of song items;
- the **lineup** (`lineup`, `lineup_custom`), so no names of people;
- `origin`, `updated_by` and every other field, including fields added later.
  The route builds an allowlist of fields instead of copying the record.

It also returns the **band arrangements** (ADR-0025) of the songs in these sets
(key, tempo, sequence), like the substitute route of ADR-0061. The client needs
them to show the key of an upcoming set, which has no `played` values yet, and
the approximate key of a past set without them ("≈ D", ADR-0046 *Fallback*).

Songs and attachments are not part of the route. The viewer sees them already as
a member of the organization (ADR-0017).

### 3. Server

- The rules of `setlists` and `arrangements` **stay per band** and are not
  widened.
- A new route `GET /api/setding/org-sets` computes the result from the caller's
  own band memberships and returns nothing else. It works like
  `GET /api/setding/lineup` (ADR-0061) and the plays route (ADR-0046 v3).
- API tests cover:
  - a band leader and a set planner see the other bands' sets in the window;
  - they see no set outside the window, no draft, no deleted set and no set of
    another organization;
  - the response contains no notes, no lineup and no `origin`;
  - band members, librarians without a band role, people of another
    organization and anonymous callers get nothing;
  - a viewer whose last leader or planner role ends gets nothing at the next
    call.
- ADR-0023's matrix gets the row *See the sets of the other bands of the
  organization, read-only, past 12 months and upcoming, without notes and lineup
  (ADR-0081)*: org admin ✓ (all sets already), librarian –, band leader ✓, set
  planner ✓, member –.

### 4. Device

- The client calls the route at **every sync** and **replaces** its stored
  result, so a set that leaves the window, is deleted or loses the right
  disappears at the next sync without a delta or tombstone (as in ADR-0061). The
  result is stored locally for offline use, with the time of the last sync.
- These sets are never edited. The client never freezes `played` in them
  (ADR-0046), because only clients with set rights in the set's own band do that.
- The sets of other bands do not count as plays of the viewer's band. The
  repertoire and the play history of the band (ADR-0046 v1/v2) stay per band.

### 5. Where the client shows it

- The **Sets tab** of a band in which the person plans sets gets *Sets of other
  bands* (*Sets anderer Bands*), an icon button in its app bar next to
  *Repertoire* (the tab has no ⋮ menu since #882). It opens a read-only list:
  upcoming sets first, in date order, then the past ones, newest first; each
  entry shows the band, the date, the name and the venue. A filter chooses the
  band.
- A tap opens the set **read-only**, like a substitute's set (ADR-0061): the
  items with markers, and per song the sounding key, tempo and sequence. The key
  comes from `played` for a past set, from the band arrangement otherwise; a
  derived key is marked approximate. Songs open in the song view as usual.
  The set does **not** open in live mode: it is not the viewer's gig.
- New UI texts go into all ARB files (ADR-0008). The website page about sets
  shows the list and the read-only set in a screenshot, in both languages
  (AGENTS.md).

### 6. Copy as a template

The read-only set view has *Copy as new set* (*Als neues Set kopieren*). It
creates a new set in a band of the same organization in which the person plans
sets (chosen when there are several):

- the name is taken over; the gig date stays empty and the lineup is the whole
  band (ADR-0061), so the planner sets both;
- song items and markers are copied in order, with the set-specific sequence;
- the set-specific **transposition is dropped**, because it is relative to the
  other band's key (ADR-0025): the copy plays in the own band's keys;
- `played` values are not copied (ADR-0046); song item notes are not on the
  device and so not copied either;
- `origin` keeps the ID of the copied set, as the set import of ADR-0043 does.

The copy is an ordinary set of the own band and is created through the normal
set rules; no new server permission is needed.

### 7. Hint in the song list and the set editor

For a person who plans sets, a song's tile shows when another band of the
organization has it in a set within **4 weeks before or after today**, for
example "Band B · Sun 14.12.", the nearest one first. It is computed on the
device from the stored sets of other bands, so it works offline. The tile is
shared by the song list and the song picker of the set editor
(`song_list.dart`, AGENTS.md), so both show it. Others see no hint, since they
do not have the data.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| Widen the `setlists` and `arrangements` list rules to the organization's band leaders and set planners | Normal delta sync, little server code | Rules are per record: lineup names and item notes go out with every set, and the 12-month window becomes a complex rule; contradicts ADR-0061's "rules stay per band" |
| **Server route, stored on the device** (chosen) | Only allowlisted fields leave the server; the window is computed on the server; offline; same pattern as ADR-0061 | One more route and local table; the whole result is fetched at every sync |
| Opt-in per band (*Sets visible to the organization*) | Each band decides | A new band field and setting; the owner wants it for every band (decision 2026-12-09); can be added later |
| Server route, online only | No local storage | No planning without a network (ADR-0001) |
| Extend the organization play history (ADR-0046 v3) with tempo and sequence | Small change, no new right | Song by song only; the order of a service and its markers stay invisible |
| Make planners set planners or organization admins of the other bands | No code | Grants write access or the whole organization, not read-only |

## Consequences

- Set planners plan with the whole organization in view, offline, without
  getting write access to other bands or seeing their people and notes.
- Every band's sets of the past 12 months and upcoming are visible to the
  leaders and planners of the other bands of the organization. This is a change
  for existing organizations; release notes and the website say so.
- The sync gets one more route call. Its result grows with the number of bands
  and sets in the window. That is a few hundred sets for a large organization,
  without attachments.
- ADR-0023's matrix and its server tests gain a row; ADR-0046's statement that
  set names and contents stay inside the band is narrowed to the play history
  route.
- The implementation follows in its own issues (server route and tests, client
  storage and sync, list and read-only view, copy as a template, hint in the
  song tile; each with screenshots and the website page).

## Decision log

- 2026-12-09: Proposed (#1674). Owner decisions: band leaders and set planners
  see the other bands' sets read-only and offline; past 12 months and upcoming
  sets; notes and lineup are not shown.
- 2026-12-09: Open points decided by the owner (#1674):
  - **No opt-out per band**: every band's sets are visible to the leaders and
    planners of the other bands; an opt-out can be added later.
  - **Song item notes stay hidden**, with no separate public note.
  - **Copy as a template**: yes (section 6).
  - **Hint in the song tile** for sets of other bands within 4 weeks before or
    after today: yes (section 7).
  - **No live mode** for sets of other bands, only the set view.
  - **Window fixed at 12 months** back, not tied to `stale_after_months`.
- 2026-12-09: Accepted by the owner (#1674). Implementation: server route and
  API tests #1677, client storage, list and read-only view #1678, copy as a
  template #1679, hint in the song tile #1680.
- 2026-12-09: Server route `GET /api/setding/org-sets` with API tests and
  ADR-0023's matrix row implemented (#1677). Organization admins get empty
  lists from it, as they read every set through the records API.
- 2026-12-09: Client implemented (#1678). Owner decision: *Sets of other
  bands* is a second icon button next to *Repertoire* in the sets tab's app
  bar, since the tab has had no ⋮ menu since #882 (§5 changed). The device
  stores the route's answer per account as JSON in the local table
  `other_band_sets_cache` (schema 55), forgets it when the account leaves the
  device (ADR-0078) and keeps it when a fetch fails. Songs of a set are
  numbered without its markers.
- 2026-12-09: *Copy as new set* implemented (#1679): an icon button in the
  read-only set view; the bands the copy can go to are the band whose sets tab
  opened the view and the other bands of the organization in which the person
  manages sets; with more than one, a dialog chooses. The app switches to the
  chosen band and opens the copy. The venue stays empty like the gig date,
  since it belongs to the other gig. A song not on the device keeps its ID as a
  missing song (#1267).
- 2026-12-09: Hint in the song tile implemented (#1680): a line with the
  nearest set of another band within 4 weeks ("Band · date", "+n" for more,
  all of them in the tooltip; of two equally near ones the upcoming one). The
  tile reads it itself, so the song list and the song picker show it alike.
  ADR-0081 is implemented completely.

## Open points

- None.
