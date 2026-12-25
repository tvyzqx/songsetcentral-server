# ADR-0088: Several dates for one set

- **Status:** Accepted
- **Date:** 2026-12-19

## Context

A church often plays the same set in several services, e.g. on Sunday at
9:30 and at 11:00. A set has one gig date (`setlists.gig_date`, ADR-0015),
since #1838 with an optional time of day. Today the band either keeps one set
and leaves one service out of the date, or duplicates the set (#1839) and then
has to make every later change twice.

The gig date drives a lot: the sections of the sets tab and the next gig
(ADR-0015 domain model), the upcoming-gig hint of the song list, the play
history and the frozen `played` values (ADR-0046), the sets of other bands
(ADR-0081, server route `org-sets`), the plays of other bands (server route
`plays`), the printed set list (ADR-0013), the notice to the lineup, set
archives and backups. Old app versions stay in use for a while and only know
`gig_date`.

Decisions taken with the owner (#1840):

- A set can have one or more dates, each with an optional time of day.
- The play history counts **every date** as a play (two services are two
  plays), which also matches what is reported, e.g. to CCLI.
- The sets list shows such a set **once**, with all its dates.

## Decision

1. **Storage.** `setlists.gig_date` stays and is always the **first** date of
   the set (or empty). A new field `setlists.extra_dates` (JSON array of
   PocketBase date strings, UTC, at most 20, default `[]`) holds the further
   dates. A set with one date has `extra_dates = []`, exactly as today. The
   time of day of every date follows #1838: local midnight means no time.
2. **Normalisation in the client.** The client reads the dates of a set as
   the sorted, distinct union of `gig_date` and `extra_dates`, and writes the
   earliest to `gig_date` and the rest to `extra_dates`. An old client that
   changes only `gig_date` therefore never loses the extra dates: it does not
   send the field, so PocketBase keeps it, and the next new client sorts the
   dates again. Without a gig date there are no extra dates.
3. **Server.** No new rule: whoever may edit the set sets its dates. A hook
   validates `extra_dates` (array of valid dates, at most 20) and clears it
   when `gig_date` is empty. The route `plays` counts every past date of a
   set as a play; the route `org-sets` returns `extra_dates` too and selects a
   set when any of its dates is in its window.
4. **Local database.** A new column `setlists.extra_dates` (JSON text, default
   `[]`), added in a new schema version per ADR-0084. Set archives, backups and
   *Duplicate* (#1839) carry the extra dates; *Copy to band* and *Copy as new
   set* keep their rules (a copy from another band still has no date).
5. **What a date means elsewhere.**
   - *Sets tab*: a set is upcoming while one of its dates is today or later
     and is sorted by that **next** date; otherwise it is past and sorted by
     its **last** date. It shows once, with all dates, e.g. "20 Dec 2026,
     9:30 and 11:00", or the days listed when they differ.
   - *Next gig, upcoming-gig hint of a song, overview*: the next date of the
     set.
   - *Play history*: every past date of the set is a play of each of its
     songs. The `played` values are frozen once, on the first date, and hold
     for all dates of the set (it is the same set with the same keys).
   - *Printed set list, notice to the lineup, sets of other bands, trash*: all
     dates.
6. **Dialog.** The set dialog keeps the first date with its time and gets
   *Add date*: each further date has its own date, optional time and a remove
   button. Removing the first date moves the next one up.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| `gig_date` plus `extra_dates` (chosen) | Old clients and both server routes keep working on the first date; no migration of existing sets; one change of a set reaches all services | The dates live in two fields that the client must keep sorted |
| One JSON field `dates` replacing `gig_date` | One place for all dates | Every query, filter and route on `gig_date` changes; old clients see sets without a date or overwrite the dates |
| A collection `set_dates` | Relational, filterable on the server | A second synced collection with its own rules, sync order and tombstones for a list of at most a few timestamps |
| Duplicate the set (#1839, already there) | No model change | Every later change twice; the use case of the issue |
| Show the set once per date in the sets list | Each service visible on its own | Two cards open the same set; owner chose one card |

## Consequences

- Easier: one set for all services of a day or a series, changed once;
  correct play counts.
- Harder: every place that reads `gig_date` must ask for the set's dates
  (a helper in the data layer) instead; the server routes `plays` and
  `org-sets` change, with tests.
- Old clients see only the first date of such a set until they are updated.
- Follow-up: the permission matrix of ADR-0023 is unchanged (same rule as
  editing the set); the rules golden file changes with the new field.

## Decision log

- 2026-12-19: Proposed (#1840), with the owner's choices: several dates with
  an optional time each, every date counts as a play, one card per set in the
  sets list.
- 2026-12-19: Accepted by the owner (#1840).
- 2026-12-19: Implemented (#1840): migration `1798500000_set_extra_dates.js` and `pb_hooks/lib/set_dates.js` on the server (validation, the routes `plays` and `org-sets`), local schema 63 (`setlists.extra_dates`), `app/lib/data/set_dates.dart` for the dates of a set, *Add date* in the set dialog. Every past date is a play also in the song's play history on the device; a set whose first date is past but a further one upcoming counts as upcoming everywhere (sets tab, overview, the upcoming-gig hint, substitute and planned gigs).

## Open points

- None.
