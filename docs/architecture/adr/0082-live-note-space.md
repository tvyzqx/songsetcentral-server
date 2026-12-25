# ADR-0082: Note space below the sequence in live mode

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

At a band rehearsal the band asked for free space between the **song
sequence** in the header of live mode and the chords, so members can write
freehand notes there (ADR-0032): "Intro 4 bars drums only", an arrow, a
reminder for the ending.

Today the header (title, key chips, sequence, hidden parts) sits on top and
the song body starts right below it, aligned to the top left; the freehand
annotation area of a page is the body below the header. Free space only
remains at the **bottom** of a page, and *Fit to page* (ADR-0007) enlarges
the font until a page is full, so on most songs there is no free space at
all. A short song, or one limited by the width of its chord lines, leaves
space at the bottom, far from the sequence the notes are about.

Forces:

- **Readability on stage** comes first (quality goal 2), but the owner
  decided that the note space takes precedence over a larger font for the
  people who want it.
- **Not every song needs notes**, and not every member writes notes.
- **Annotations are stored in page coordinates** with a layout fingerprint
  (ADR-0032); anything that moves the song body on a page must be part of
  that fingerprint, or strokes land on the wrong chords.
- **Page turns stay instant**: the fit runs ahead in idle time (ADR-0007);
  the note space must not add work to a turn.

## Decision

Owner decisions of 2026-12-10 (#1710).

### 1. Where

The note space is a **gap between the header and the song body** on every
page of a ChordPro song in live mode. It belongs to the **annotation area**
of the page (the strokes of ADR-0032 can be drawn in it), not to the header.
It is empty: no line, no tint, no label, so a page without notes looks like
today with more air below the header.

No side margin, no vertical centring of the song (see the alternatives).

### 2. How much

A choice of three sizes:

| Size | Gap |
|---|---|
| None | 0 (today's layout) |
| Small | 2 line heights |
| Large | 4 line heights |

A line height is that of a lyrics line at the song's **fitted** font size,
so the gap grows and shrinks with the text and stays proportionate on every
device.

### 3. The note space comes first

*Fit to page* and the page split count the gap in: the song is fitted into
the page height **minus the gap** (solved together with the font size, since
the gap depends on it). A full song therefore gets a smaller font when a note
space is chosen; this is the price the owner accepted. The minimum font size
of fitting stays as it is; a song that does not fit even at the minimum is
split into pages as today, each page with the gap.

### 4. Leftover space goes to the note space

When a page is not filled (a short song, the font limited by the width or by
the maximum font size, the last page of a split song), the remaining height
is **added to the gap** instead of staying at the bottom: the song body is
aligned to the **bottom** of the page area, and all free space collects below
the sequence. With *None* chosen, leftover space stays at the bottom as
today (the choice *None* means "today's layout", not "no space").

Consequence the owner accepted: with a note space, the chords start at
different heights from song to song and from page to page.

### 5. Scrolling songs

A song that cannot be split into pages and scrolls (ADR-0007) gets the gap
once, at the top of its scroll content, without leftover space.

### 6. Personal, per song, with a default

The size is a **personal adjustment per song** (layer 3, ADR-0006), stored in
the personal overlay (`note_space`: `none`, `small`, `large`, or empty for
the default) and synced with it (ADR-0020), like the font scale. A personal
default in the settings (live mode section, ADR-0050) applies to every song
without its own value; it is a synced user setting (ADR-0027), default
*None*, so nothing changes for anybody who does not choose it.

It is set in live mode in the **Font** menu of the control bar (next to
Smaller, Larger and Fit to page) and in the personal panel of the song. The
band and set layers do not get it: the space is for one's own notes.

### 7. Freehand annotations stay in place

The layout fingerprint of ADR-0032 gets the **note space** (its size: none,
small or large; with the other fields of the fingerprint it also decides the
leftover space added to the gap). Changing the size, or a change
that moves the body (another font size), makes the fingerprint differ, and
strokes fall back to their **line anchor**: marks on the text move with it,
notes in the gap stay near the first line below them. Strokes drawn before
this ADR have no value for it and count as *None*.

### 8. ChordPro only

PDF attachments keep their layout; their strokes are anchored to fixed pages
(ADR-0032) and can already be drawn on the page and its margins. The song
screen (scrolling, annotations read-only) and the song PDF (ADR-0074) do not
get the gap.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Gap below the sequence, counted in by the fit (chosen)** | Space is always there where the notes belong; full width for the chords; one choice per song | Smaller font on full songs; chords start at different heights with leftover space |
| Centre the song vertically when there is space | No setting; looks balanced | Space only on short songs, none with *Fit to page*; split into halves above and below; chords jump from song to song |
| Margin on the right side | Space beside the parts the notes are about | Takes width: chord lines need it, the font gets much smaller in portrait |
| Fixed gap for everybody | No setting | Costs every member font size, also those who never write notes |
| Set by the band leader per band or set | One layout for the whole band | Notes are personal (ADR-0032); members who do not write lose font size |
| Gap only from leftover space, never shrinking the font | Font size never suffers | No space on most songs with *Fit to page*, the case the band asked about |

## Consequences

- Members who write notes get a reliable place for them below the sequence;
  everybody else sees no change.
- `fitSong` and the page split take the gap into account; the fit cache key
  includes the size. The gap is part of the prepared page, so turns do no
  extra work.
- The personal overlay (`personal_overlays.note_space`, schema 56), its sync
  (`note_space` in the server overlay's `data`, no server migration) and the
  backup archive get the new field; the user settings get the default
  `noteSpace`.
- The layout fingerprint of annotations gets a new field; existing strokes
  keep their place as long as the size stays *None*.
- The live mode page of the website (de and en) explains the note space,
  with a screenshot of a page with a note in it.

## Decision log

- 2026-12-10: Proposed (#1710), with the owner's answers of the same day:
  below the sequence; none / small / large (0, 2, 4 line heights); the space
  comes first in the fit; leftover space goes into it; per person and song
  with a default in the settings; ChordPro only.
- 2026-12-10: Accepted by the owner (#1710). Implementation: overlay field and default #1714, live layout #1715, controls #1716, website page #1717.
- 2026-12-10: Data part implemented (#1714): `personal_overlays.note_space` (schema 56), synced as `note_space` in the server overlay's `data` like the other personal adjustments, so the server needs no migration (the issue assumed one); an unknown value counts as the personal setting. The default `noteSpace` is a personal (synced) setting, default *None*.
- 2026-12-10: Layout implemented (#1715): `fitSong` keeps `noteLines` line heights free above the song (the gap grows with the font while fitting), the page split leaves the gap free on every page, the body stands at the bottom of the page area below the gap when a space is chosen, a scrolling song gets the gap once at the top. The fingerprint stores the size (`notes` in its JSON), not the measured gap: the rest of the fingerprint already fixes where the leftover space goes.
- 2026-12-10: Controls implemented (#1716): *Space for notes* (*Platz für Notizen*) as a submenu of the **Font** menu of the live control bar, a chip in the personal adjustments of the song (with *As in the settings*, counted as an adjustment: dot and reset) and a choice in *Screen & live mode* of the settings. As for the verse chords, choosing the size of the setting in live mode stores no choice for the song. The menu is offered for every song of live mode; it has no effect on PDF pages and the drummer song map.
- 2026-12-10: User documentation (#1717): a section *Space for notes below the sequence* on the freehand annotations page with a screenshot (`note_space`), and the option on the live mode, personal adjustments and display settings pages, in German and English.

## Open points

- Are 2 and 4 line heights the right sizes, after a test on a tablet in both
  orientations?
- Should leftover space also go to the note space when *None* is chosen
  (today it stays at the bottom)?
- Drummer mode's song map (ADR-0026): the same gap, or none?
- The song screen shows annotations by their line anchor; notes drawn in the
  gap then sit above the first line, possibly over the header. Leave them
  there, or hide strokes anchored above the first line on the song screen?
