# ADR-0077: Versions of a song beyond languages

- **Status:** Accepted
- **Date:** 2026-12-05

## Context

A band often plays a song in more than one version: acoustic, short, simplified
for beginners, or a live version with other chords. Each has its own ChordPro text
(ADR-0003), so each is a song of its own in the library, and nothing shows that
they belong together. ADR-0053 links the language versions of a work with a group
ID on the song (`songs.work_id`) and explicitly excludes these other variants.

The owner's first idea was to attach further ChordPro texts to a song, like PDFs
and images (ADR-0009), with one of them as the master. The discussion (#1506)
came to another direction:

- **An attachment is only shown.** An attached ChordPro text could not be
  transposed, put into a set, arranged per band (ADR-0025), adjusted per person
  (ADR-0006) or played live. As soon as it can, it is a song.
- **A master brings the problems ADR-0053 names for an "original":** a place to
  store it, rules for when it is deleted, and conflict handling when two devices
  choose different masters offline. The set already decides which version is played.
- The use case is another version **for the whole band**. Parts per instrument
  (horn lines, a bass riff) are a different problem and not covered here.

What the existing layers already cover, and what is missing:

| Need | Covered by |
|---|---|
| Another key, sequence or tempo per band | Band arrangement (ADR-0025) |
| Own key, capo, display | Personal overlays (ADR-0006) |
| Another language, a free adaptation | Language versions (ADR-0053) |
| Other lyrics or chords in the same language | Nothing: two unlinked songs |

## Decision

### One group per work

`songs.work_id` links **every version of a work**, not only its language versions.
A version differs in language, in lyrics or chords, or in both. What ADR-0053
decides for the group stays: all versions are **equal** (no master, no original),
a group lives within one organization, there is no collection for the work, and
linking is done by hand.

A version that only differs in key, sequence or tempo should stay a band
arrangement (ADR-0025) or a set item's own sequence; the app does not enforce this.

### Data: a label on the song

| Field | Meaning | Default |
|---|---|---|
| `songs.version_label` | Short free text naming the version ("Acoustic", "Short") | empty = no label |

- Free text on one line, at most 40 characters, trimmed; the dialog suggests the labels already
  used in the library and a few common ones in the UI language (*Acoustic*,
  *Short*, *Simplified*, *Live*). The label is stored as typed and not translated.
- A song without a label is not a default version; it is simply a version without
  a name of its own.
- The label is useful only in a group, but is kept when the song is unlinked.
- It is a **link field** like `work_id` and `language`: synced with the song
  record, last writer wins per field, never opens the conflict dialog of the
  ChordPro text and leaves the last editor of the song unchanged (ADR-0053, #804).
- The label is not part of the ChordPro text, like the language (ADR-0053).

### In the app

- **Wording:** *Language versions* becomes *Versions* everywhere a group is meant
  (song menu *Versions …*, the picker, *Switch version …* in sets, the hint in the
  song list). The language of a song keeps its own menu entry and filter.
- **Label:** set in the versions picker, next to each linked song, and for the
  current song itself.
- **Name of a version** (chips in the song view, the list when switching a set
  item), from what distinguishes it in its group:
  1. the language alone when no other version has that language;
  2. language and label ("German · Acoustic") when versions share the language
     and differ in the label; the label alone when all versions have one language;
  3. the title when neither distinguishes it (today's fallback).
- **Song list:** every version stays its own row. The label is a tag next to the
  language tag, shown without the "more than one language" condition of the
  language tags. The hint that other versions exist keeps the translate icon when
  one of them is in another language and uses a neutral versions icon otherwise.
  The search finds a song by its label.
- **New version from a song:** *Create version …* in the song menu copies the
  ChordPro text into a new song with the same `work_id`, asks for the label and
  opens the editor. Attachments and band arrangements are not copied. Other copies
  of a song (another library, both versions of a conflict) stay unlinked (ADR-0053).

### Sets, live mode and projection

- A set item still points to **one concrete song**; set planners switch it to any
  other version of its work. Band arrangement, transposition, the set item's own
  sequence and the message about a changed key behave as in ADR-0053.
- Played songs (ADR-0046) are counted per version.
- **Lyrics projection (ADR-0068):** the second language is taken from the version
  in that language. When several versions have it, the app prefers the one with
  the same label as the song on stage, then the one without a label, then the first
  by title.

### Personal adjustments

Unchanged from ADR-0053: per version, with the offer to copy the musical ones from
another version of the work.

### Permissions (ADR-0023)

| Action | Who |
|---|---|
| See the versions and their labels | everyone who sees the song |
| Link, unlink, set the label | whoever may edit the song |
| Create a version from a song | whoever may create songs in the library |
| Switch a set item to another version | whoever may edit the set |

The server enforces this with the existing rules of `songs` and `set_items`; the
new field is validated (length) and covered by the permission matrix test with
direct API calls as the refused roles.

### Trash, archives and older clients

- Trash and purge follow the song, as for `work_id` (ADR-0043).
- Song, set and backup archives write `versionLabel` per song; an import sets it on
  new songs. Older archives import as before.
- Older clients ignore the field. They already show versions that share a language
  by their title, so a group with variants stays usable there; no raise of the
  minimum client version (ADR-0029).

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Extend `work_id`, label on the song** (chosen) | One group, one picker, switching in sets and the projection work as they are; one small field | "Language versions" must be renamed; a group can mix languages and labels |
| ChordPro texts as attachments of a song | Looks like PDFs and images; the song list stays short | Not transposable, not in sets, no arrangement, overlays or live mode; or a second kind of song |
| A master version per work | A default when a song is added to a set | Storage, deletion and offline conflicts (ADR-0053); the set already names the version |
| A second group ID for variants (`variant_id`) | Language versions stay exactly as they are | Unclear whether the English acoustic version belongs to the German acoustic one, to the English one or to both; two pickers |
| A fixed list of kinds (acoustic, short, live, …) | Translated, filterable, an icon per kind | Never complete; bands name their versions themselves |
| Label as `{x_version}` in the ChordPro text | Travels with the text and every export | Changing it would change the text and open text conflicts; the owner keeps such data outside the text (ADR-0053) |
| Only the title ("Song (Acoustic)") | Nothing to build | No link, no switching in sets, today's state |
| Variants as sections of one song chosen by the sequence | One song | Only for versions with the same parts; one text grows unreadable |

## Consequences

- Server: one new field on `songs` with a migration, its validation, `LINK_FIELDS`
  extended, tests (ADR-0015).
- Client: a new synced column on the local `songs` table, the outbox pushing it as
  a link field, the label in the picker, version names, the song list tag and hint,
  *Create version …*, the projection's choice; renamed texts and new ones in all
  ARB files (ADR-0008).
- Archive formats get `versionLabel` (`docs/formats/song-archive.md`).
- The website page on language versions becomes the page on versions, with new
  screenshots in both languages (ADR-0030).
- ADR-0053 changes in one sentence (variants are no longer excluded) and keeps
  everything else, with a decision log entry.

## Decision log

- 2026-12-05: Proposed with issue #1506 after a discussion with the owner, who
  asked whether further ChordPro versions could be attached to a song with one as
  the master: versions are songs, all equal, linked by the existing group ID, named
  by a free-text label; the case is a version for the whole band.
- 2026-12-05: Accepted by the owner (#1507).
- 2026-12-05: Implementation split into #1509 (server field), #1510 (client data
  and sync), #1511 (picker, version names, sets), #1512 (song list), #1513 (lyrics
  projection), #1514 (archives) and #1516 (*Create version …*).
- 2026-12-05: *Create version …* is part of the first implementation (owner,
  #1516), resolving the open point on it.
- 2026-12-05: Server field implemented (#1509): `songs.version_label`, at most 40
  characters on one line, trimmed by the hooks, a link field (no base revision,
  `content_revision` and the last editor kept); details in ADR-0015.
- 2026-12-05: Client data and sync implemented (#1510): the column
  `songs.version_label` (schema 49), pushed on its own from the outbox as the
  third link field (`SongLinkField.versionLabel`) and with the create of a new
  song, pulled unless a local change of it is pending;
  `SongRepository.setVersionLabel` trims it and refuses more than 40 characters
  or control characters. Nothing in the UI yet.
- 2026-12-05: Picker, version names and sets implemented (#1511). *Language
  versions* is *Versions* in every text about the group (all ARB files). The
  picker lists the song itself above the linked versions; a label chip below each
  (*Label …* while empty; on a phone a tap on the version's chip) opens the text
  dialog with the labels used in the library and *Acoustic*, *Short*,
  *Simplified*, *Live* as suggestions; labels are saved with the links and undone
  with them, and a song that could not be linked keeps its label. Names
  (`versionName`) follow the three rules above with one refinement: among
  versions that share a language while others do not, the single version without
  a label is named by the language alone ("German" next to "German · Acoustic")
  instead of its title. The chips of the song view use a neutral icon instead of
  the translate icon when all versions have one language. `SongListEntry` carries
  the label for the song list (#1512).
- 2026-12-05: Song list implemented (#1512), in `song_tile.dart`, so the song
  picker of a set follows: the label as a tag after the title and the language
  tag (`SongVersionLabelTag`, in every library), the hint of other versions with
  the translate icon when the group has more than one language and a layers icon
  otherwise (`watchWorkCounts` returns both), its tooltip speaking of versions.
  The search finds a song by its label: the full-text index gets the column
  `version_label` (schema 50, built again by the migration; a database older than
  schema 10 now gets its index at the end of the migration). Hits are not marked
  in the label.
- 2026-12-05: Lyrics projection implemented (#1513): `secondLanguageVersion`
  chooses among several versions in the second language as decided (same label
  as the song on stage, then no label, then the first by title; never the song
  itself). As before it reads the language set by hand only; versions whose
  language is only detected are not paired (#1528).
- 2026-12-05: The projection's choice reads the language set by hand, else the
  detected one (#1528, ADR-0068).
- 2026-12-05: Archives and copies implemented (#1514): song, set and backup
  archives write `versionLabel` per song (format version unchanged, the field
  is optional); the import sets it on new songs only, trimmed, and ignores a
  value that is no valid label; replacing the local library restores it.
  A copy into another library keeps the label, also when the copy is not
  linked there.
- 2026-12-05: *Create version …* implemented (#1516):
  `SongRepository.createVersion` copies the ChordPro text and the language set
  by hand into a new song of the same group with the label asked for (it may
  stay empty), in one transaction; the new version opens in the editor. Nothing
  else is copied (attachments, band arrangements, personal adjustments, review
  status). The menu entry needs the right to create songs in the library and,
  when the song has no group yet, the right to edit it, because starting a
  group sets its `work_id` (ADR-0023); no new server rule.

## Open points

- A filter of the song list by label, once libraries use labels.
- Parts per instrument in one song (not a version of the song for the whole band).
