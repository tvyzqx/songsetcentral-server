# ADR-0087: Notes on set markers

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

A set marker (ADR-0047) has an icon and a text of at most 24 characters. A band
asked for more (#1813): a Bible passage read between two songs, or the words that
introduce a new song. People write these on paper or in their phone today, and
asked whether a text file, PDF or image could be added to the set.

- The 24 characters are deliberate: the text is a title that has to fit in the
  divider line of the printable set list. ADR-0047 sent anything longer to the
  song's notes, but a reading belongs to this one set and to no song.
- Sets are edited on a computer or in the browser as well, where a text from any
  source can be pasted.
- Markers are items in the JSON of `setlists.items`, whose `note` field already
  holds the marker's short text.

## Decision

### A notes field on the marker

1. A marker gets an optional, multi-line **notes** field next to its title. The
   title keeps its limit of 24 characters and all rules of ADR-0047.
2. The notes belong to the **marker**, so to one place in one set. They are not
   the notes of a song and neither read nor change them. An introduction to a
   song goes on a marker in front of it.
3. **Plain text** with line breaks and blank lines, no formatting, at most
   **5000 characters**, filled by typing or pasting. A paste that is too long is
   cut at the limit, and the dialog says so.
4. **No import of files** (text, PDF, image).

### Who sees and edits them

The notes are part of the set: every member who sees the set reads them, and
whoever may edit the set edits them (ADR-0023). There is no new permission. The
field says that the whole band can read the notes.

### Where they show

| Place | Notes |
|---|---|
| Marker dialog | A multi-line field below the title, with a counter near the limit |
| Set editor | A small notes symbol in the marker's row, not the text |
| Live mode, marker with notes | Icon and title small at the top, the notes below, left-aligned in large type, scrollable; *next* scrolls on to the end of the notes before it goes to the next item |
| Live mode, marker without notes | As today |
| Printable set list (ADR-0013) | Not shown |
| Lyrics projection (ADR-0068) | **Never sent**, also when markers show as text |
| Sets of other bands (ADR-0081) | Not sent; the server's allowlist of fields stays as it is |
| Copy of a set, backup, set archive (ADR-0043) | Included |

### Data

- **Server:** a new optional field **`details`** in the item JSON (`note` is taken
  by the title). No schema change; the limit is checked in the app only, as for
  the title. The size limit of `items` (1 MB) still applies.
- **Client:** a nullable column `set_items.details`, in one schema migration
  (ADR-0084). The migration moves a `details` value that an older version kept in
  `extra` into the column.
- **Older apps** from 0.17.0 keep the field in `extra`, but do not show it. For
  apps before that, the server hook `pb_hooks/setlists.pb.js` keeps the stored
  value of an item sent without the field, as for `icon`.
- **Clearing:** because of that hook, a missing field means "unknown", not
  "empty". Apps with this ADR therefore always send `details` for a marker, as an
  empty string when there are no notes.

### Not in this decision

Private notes that only their author sees, notes on the song items of a set,
formatting, and files on a marker. Each can follow on its own if bands ask for it.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Separate notes field on the marker, plain text** (chosen) | Title and divider stay as they are; text scales to the tablet, works offline, is corrected in seconds; uses the existing sync | Layout of a source document is lost; text has to be pasted |
| Raise or drop the 24-character limit | No new field | Long texts break the divider line and the set list |
| Import a text file into the notes | One step less for people who have a file | Encodings and file pickers on every platform for what copy and paste does |
| PDF or image on a marker | Keeps the layout; photo of a paper note possible | Attachments hang on songs today: new storage, rules, quota, sync and clean-up; poorly readable on stage; not editable |
| A song that holds only the text | Works today | Appears in the song list, the play statistics and song reports |
| Notes on each song item of the set | Introduction sits with its song | Competes with the song's notes; needs room on the song page; a reading has no song |

## Consequences

- Readings and announcements move from paper into the set, offline on every
  device, and somebody else can take over an announcement.
- Whoever wants to keep notes to themselves still needs another place for them.
- The live page of a marker becomes a scrolling page with its own tests for
  pedal, tap zones and font size.
- The projection and the sets of other bands need tests that prove the notes
  never leave through them.
- A set with many long notes makes the set JSON larger; 20 full markers are
  about 100 KB.
- ADR-0047 no longer sends longer texts to a song's notes but points here.

## Decision log

- 2026-12-16: Proposed (#1813). Owner's direction: a notes field on the marker,
  not on the song, and no import of files.
- 2026-12-16: Accepted by the owner (#1813). Implementation: data #1815, dialog
  and set editor #1816, live mode #1817.
- 2026-12-16: Data layer implemented (#1815): local schema 62, sync, backup, set
  archive, the server's keep rule.
- 2026-12-16: Dialog and set editor implemented (#1816). The field for the short
  text is now called *Title*, to tell it from the notes. A tap beside the dialog
  no longer closes it, so that a long text is not lost.
- 2026-12-16: Live mode implemented (#1817). The notes follow the person's font
  size for songs, 1.25 times as large, in lines of limited width. On a phone in
  drummer mode, where every turn is a song, they can only be scrolled by hand.
- 2026-12-16: The owner confirmed the text size, 1.25 times the font size of the
  songs (resolves the open point).

## Open points

- None.
