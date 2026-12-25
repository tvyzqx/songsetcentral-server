# ADR-0046: Song play history per band

- **Status:** Accepted
- **Date:** 2026-11-20

## Context

Bands keep asking how they played a song the last time: in which key, at which
tempo, with which sequence. The answer is spread over past sets today, and it is
not reliable there either:

- A set item's transposition is relative to the band's key (ADR-0025), and the
  band's key is relative to the song's key. When the band arrangement or the
  song's `{key}` changes later, a past set shows the new key, not the one played.
  The same holds for tempo and sequence, which come from the arrangement unless
  the set item overrides the sequence.
- Sets of a band are visible to the band only (ADR-0017, ADR-0023); the song
  library belongs to the organization, so "who else plays this song" cannot be
  answered on the device.
- Everything that is shown on stage must work offline (ADR-0001); ChordPro is
  parsed only in the client, so the server cannot resolve a key (ADR-0003).

Owner decisions for the scope (#659): a song in a past set counts as played; the
number of gigs and venues are not needed.

## Decision

### What counts as a play

A **play** is a song item in a non-deleted set of a band whose `gig_date` has
been **played**: two hours after its start for a date with a time of day (about
an hour of service and an hour to spare), from the next day on for a date without
a time (#1902). The server route `plays` sends every date that has started; the
app applies the rule on the device, because only it knows the local time zone of a
date without a time (stored at local midnight). A song that
appears twice in one set counts once. Sets without a gig date do not count. There
is no marking of skipped songs.

### Frozen values in the set item

Each song item of a set gets the resolved values it was played with, stored in
the item JSON of `setlists.items` (ADR-0015) and in local columns:

```json
{"id": "…", "type": "song", "song": "…", "transpose": -2,
 "played": {"key": "D", "tempo": 96, "sequence": "I V C V C B C C O"}}
```

- `key` is the sounding key after song, arrangement and set item (personal
  overlays and capo are not part of it), written as a ChordPro key; `tempo` and
  `sequence` are the resolved values; each is omitted when unknown.
- **When:** the values are written once, when the set's gig date is reached
  (`gig_date <= today`), by the first client of a person who may edit the band's
  sets (band leader or set planner, ADR-0023) that runs a sync on or after that
  day, up to **14 days** after it; later the set stays approximate (see
  *Fallback*), because the arrangement may have changed since. The local library
  is frozen when the app starts. Before the gig day nothing is stored and the
  history derives nothing from the set, because it is not a play yet.
- **Frozen:** once written, clients never rewrite `played` of a set whose gig
  date has passed, also when the arrangement or the song changes later. Editing
  such a set by hand (e.g. fixing the key afterwards, or adding a song) updates
  `played` of the edited item only.
- **Fallback:** a past set without `played` (older sets, or nobody with set
  rights synced in time) is derived from today's song and arrangement and shown
  as approximate ("≈ D").
- **Older clients** (before 0.17.0) drop unknown item fields when they save a
  set. A server hook (`server/pb_hooks/setlists.pb.js`) keeps the stored
  `played` of an item that is sent again with the same ID but without the field,
  so no update is forced. From 0.17.0 on, clients keep unknown item fields (a
  local column `extra`) and send them back, so later additions need neither.
- No new permission: `played` is part of the set and covered by the existing set
  write rules; the hook runs only for requests that pass them.

### Steps

1. **v1 – song and set editor** (#660), local only:
   - Side panel *Played* in the song view, behind a history icon with the
     number of plays (also for the local library), with the band choice of the
     arrangement panel: plays in total and in the last 12 months, last and first play, the
     latest plays with date, set name, key, tempo and sequence, *Show all*; a key
     that differs from today's band key is highlighted.
   - Set editor: the key picker shows "Last D on 12.10.2026 · mostly D (12 of
     14)"; the song picker shows when each song was last played ("never").
2. **v2 – band repertoire** (#661), computed locally: *Repertoire* in the ⋮
   menu of the **Sets tab** (#853) opens the view for the current band: most played
   songs, songs not played for a while and never played songs of the
   organization's library, for 12 months or all; the song list gets the sort
   *Last played* and the filters *Never played* and *Not played for a while*.
   - "Not played for a while" means no play for longer than a **threshold per
     band**: new field `bands.stale_after_months` (default 6, 1–36), synced with
     the band. Band leaders and set planners change it; since set planners may not
     edit the band otherwise, a server hook lets them change this field only, and
     the API tests cover both (ADR-0023 matrix).
3. **v3 – organization** (#662): a custom server route returns, per song, the
   bands of the organization that played it with last date, key, count and the
   **gig date of every play** (#1802); never set names, venues, notes or the order
   of a set. Every member can therefore tell which songs another band played on
   which day; the owner accepted this for the statistics by period. **All members of the organization** may read
   it (the library is shared with the whole organization, and substitutes often
   play in several bands); the route answers only for organizations the caller is
   a member of, enforced and tested on the server and added to the matrix of
   ADR-0023. The client fetches the aggregate **with every sync and stores it
   locally**, so it is shown offline with the date of the last sync. The song card
   shows *Other bands*; organization admins and librarians get *Library usage*
   (songs no band plays, linked to the trash of ADR-0043).
4. **Statistics by period, band and organization** (#1802): the repertoire view
   counts the plays of the last 12 months, all time, a calendar year or a range of
   days, most or least played first, and shows any band of the organization or all
   its bands together. The person's own bands come from their local sets; other
   bands and the organization from the plays stored at the last sync, with its
   date. The period and the order apply to the played songs; *not played for a
   while* and *never played* always look at all plays. The threshold per band
   applies to the person's own bands, the default of 6 months to the others.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| Derive everything from today's arrangement (no stored values) | No data change | Wrong exactly when the key changed, which is when the question comes up |
| Store `played` whenever a set is saved | Simple | Stale when the arrangement changes between planning and gig |
| Store on save and rewrite upcoming sets on every arrangement change | Always current before the gig | Many automatic set writes, conflicts with people editing the set |
| Freeze on the gig day (chosen) | One write per set, values of the evening | Stale if the arrangement changed after the gig but before anyone with set rights synced |
| Snapshot in a separate `plays` collection | Independent of sets, easy to query on the server | New collection, sync and rules for data the set already has |
| Count plays from live mode | Only songs really played | Each member navigates independently (ADR-0007): counts per device, not per band; privacy |
| Server computes the history | Also for v3 | The server cannot resolve keys (ADR-0003), and v1/v2 must work offline |

## Consequences

- The question "how did we play it last time" is answered offline, on the song
  and in the set editor, with the values of the evening.
- `setlists.items` grows by a few bytes per song item; the local schema gets new
  columns and a migration.
- No forced update: the server keeps what older clients would drop.
- v2 adds the band field `stale_after_months` with a field-level exception for
  set planners, enforced by a server hook.
- v3 adds the first aggregated read across bands; it needs its own permission
  tests and a new row in ADR-0023's matrix.
- Backups (ADR-0043) carry `played` with the set items.

## Decision log

- 2026-11-20: Proposed (#659); a song in a past set counts as played, no gig
  counts or venues (owner).
- 2026-11-20: Open points decided (owner): the repertoire view lives in the Sets
  tab; the threshold for "not played for a while" is configurable per band
  (default 6 months) by band leaders and set planners; all organization members
  see other bands' plays; v3 is fetched with every sync and stored for offline
  use.
- 2026-11-20: Accepted (owner).
- 2026-11-20: v1 implemented (#660). Details: frozen at most 14 days after the
  gig day; the local library is frozen at app start; songs added or changed by
  hand in a set whose gig day has come are frozen right away; unknown item
  fields kept locally. Instead of raising the minimum client version, a server
  hook keeps `played` when an older client saves a set without it (owner).
- 2026-11-20: v2 implemented (#661). Details: a *Repertoire* icon in the app bar
  of the Sets tab; most played shows the top 10; the threshold is chosen from 1,
  2, 3, 4, 6, 9, 12, 18, 24 or 36 months or the default (`0` on the server), and
  set planners are limited to it by a hook that refuses any other field in the
  request; the local library keeps the default of 6 months; the song list's
  order *Last played* and its filters use the band of the library shown.
- 2026-11-20: v3 implemented (#662). Details: `GET /api/setding/plays/{organization}`
  (`pb_hooks/lib/plays.js`) for active members of the organization, 404 for
  everyone else; the key is that of the most recent play with frozen values, so
  older sets without them give no key; "today" is UTC on the server. The client
  fetches it after the push of every sync and replaces its local copy
  (`org_plays`, schema 26; the fetch time as a sync cursor); offline the last copy
  stays. The Played panel shows *Other bands* below the band's own plays, also
  when the band never played the song; *Library usage* is in the menu of the
  songs tab and offers moving a song to the trash.
- 2026-11-22: *Repertoire* moved from an app bar icon of the Sets tab to the top
  of its ⋮ menu (#853), as it is used rarely; every role sees the menu, import and
  trash stay with those who may manage sets.
- 2026-12-04: Next to *last played*, a song tile shows the song's next gig as a line of text (set name and date) under the song, in the song list and in the song picker of a set alike, instead of a calendar icon whose tooltip a touch screen hardly shows (#1467).
- 2026-12-09: ADR-0081 (accepted, #1674) lets band leaders and set planners see
  the sets of the other bands of their organization read-only, through a route
  of its own. The plays route of v3 keeps returning no set names or contents.
- 2026-12-16: Statistics by period, band and organization (#1802). The plays route
  also returns the gig date of every play, to **all members** of the organization
  (owner; alternatives were counts per month, or exact dates only for people with
  a role). The device stores them in `org_plays.play_dates` (schema 61). Additive:
  older clients ignore the field, and without it (an older server) the view asks
  for a sync.
- 2026-12-19: A set with several dates (**ADR-0088**, #1840) is a play on each of its past dates, on the device and in the server route `plays`; its `played` values are frozen once, on its first date, and hold for all of them.
- 2026-12-20: A date with a time of day counts as played two hours after its start, one without a time from the next day on, as before (owner, #1902). The server route `plays` sends every started date and the app filters them by this rule; the freezing of `played` on the gig day is unchanged.

## Open points

- None.
