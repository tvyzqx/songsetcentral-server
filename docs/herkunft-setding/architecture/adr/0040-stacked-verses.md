# ADR-0040: Stacked verses as a display transformation

- **Status:** Accepted
- **Date:** 2026-11-19

## Context

Verses of a song often share their chords. #518 added a personal option to
show the chords in the first verse only. Some musicians prefer the layout of
hymnals instead (#521): each line of chords once, and below it the matching
line of every verse, so they can read any verse under its chords:

```
       [A]    [B]    [C]
1. Erste  Zeile des Verses 1
2. Erste  Zeile des Verses 2
```

The ChordPro text is the single source of truth (ADR-0003) and personal
adjustments never change it (ADR-0006). Freehand annotations are anchored to
source lines (ADR-0032). The song view and live mode share one renderer and
one layout measurement used to fit songs to pages (ADR-0007).

## Decision

1. **One personal choice, three values.** *Chords in verses* is a layer 3
   adjustment (ADR-0006) with the values *all*, *first verse only* (#518) and
   *verses stacked* (#521); it replaces the boolean of #518.
2. **A transformation of the parsed song.** `stackVerses` in the `chordpro`
   package turns a parsed `Song` into another one, like
   `firstVerseChordsOnly`; it is applied after the set or band sequence, so
   only the shown verses are stacked. The ChordPro text is never changed.
3. **Grouping.** Verses are sections with the verse role (ADR-0033).
   Consecutive verses form a group with a first verse that has chords when
   they have the same lyric and empty lines with the same chord sequence
   line by line (chord positions may differ). A verse without any chords
   joins when its lines match the lyric lines of the first one. Verses with
   other content (comments, tabs, images, format directives) are never
   stacked. Other sections between the verses stay where they are. A verse
   with the same lyrics as an earlier one of its group adds no row and is
   left out with the group (#953).
   **Small differences (#1913):** lyric lines match when their chords are
   the same or one line's chords are in the same order in the other's and
   are at least half of them; the stacked chord line holds every chord. A
   section may have more lines than the others at its end (also the
   leader); a verse without chords may stop early. Conflicting chords at
   the same place, a line without chords against one with chords, and
   other line kinds at the same place still keep the sections apart.
4. **Placement.** A group is shown in place of its first verse as one
   section, labelled `Verse 1–3` when the first and last label end in a
   number, otherwise with the first verse's label. The later verses of the
   group are left out.
5. **New line type `StackedLine`.** The stacked section holds `StackedLine`s:
   the chords of each column and a `StackedRow` per verse with the verse's
   number (from its label, else its position), its own `LyricLine` and the
   text under each chord (none for a verse without chords; empty under a
   chord the verse does not have). A `StackedLine` has rows only for the
   verses that have the line, and per column the verses that have its
   chord when not all rows with chords do (`only`, #1913). Lines of chords
   only and empty lines stay single lines. `StackedLine` is never parsed from
   ChordPro.
6. **Rendering.** A column of verse numbers, the chords once, and the verses
   with chords as rows in columns as wide as their widest cell, so words
   under a chord line up; a hyphen joins the syllables of a word split by a
   chord (#532). The columns wrap together. Verses without chords
   follow with their text in one piece. A chord only some verses have is
   shown in parentheses with the numbers of those verses subscript and
   small in the style of the row numbers, `(A/C#)₂.` or `(G)₁,₃.` (#1913),
   in the song view and the song PDF. The layout measurement mirrors this.
7. **Annotations.** Each row is marked as its verse's source line (on its
   verse number), so freehand annotations follow their line into the block;
   the layout fingerprint records the choice, so strokes drawn on another
   layout fall back to their line anchor (ADR-0032).

8. **Stacked choruses (#953).** A second, independent layer 3 setting
   *choruses stacked* (a boolean next to *chords in verses*, a tick in the
   same menu) applies the same transformation to the sections with the
   chorus role (`stackChoruses`; `stackVerses` and `stackChoruses` share
   `stackSections`). It is applied before the verse choice, so verses,
   choruses or both can be stacked. Choruses that only repeat the words of
   an earlier one add no row, so a song whose choruses are all the same is
   not changed and the tick is disabled; `{chorus}` recalls stay where they
   are. It is synced in the overlay data (`stacked_choruses`), kept in
   backups and recorded in the layout fingerprint (`choruses`).

9. **A default on the device (#1493).** *Chords in verses* and *choruses
   stacked* are also device settings (layer 4b, ADR-0027: `verseChords`,
   `stackedChoruses`; what fits depends on the screen, like the columns),
   in the settings under *Screen*. The layer 3 fields are nullable: null
   follows the device, a value is the choice of the song and wins, also
   *all* or *not stacked* against another default. Choosing what the device
   has stores null, as for the chord view (ADR-0055), so only a real
   difference counts as an adjustment (dot, reset); the reset returns to
   the device setting. The song view, live mode, the layout fingerprint and
   the song PDF (ADR-0074 §3) use the resulting value. Live mode offers the
   menu only where a choice changes the song or the song has its own
   choice, not for the default alone.
   - **Existing data and older clients.** Before, every overlay had *all*
     and *not stacked*, chosen or not. These count as no choice: the
     migration (schema 47) sets them to null, and so does a pull or an
     archive import. A choice of *all* or *not stacked* is therefore marked
     (`verse_chords_chosen`, `stacked_choruses_chosen` in the overlay
     `data`; `verseChordsChosen`, `stackedChorusesChosen` in archives).
     Older clients read null as *all* / *not stacked*; when one saves the
     overlay, the marks are lost and the song follows the device again. No
     server migration.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| Transformation of the parsed song with a new line type (chosen) | Song view, live mode, sequences and layout reuse the existing pipeline; the source stays unchanged | A new line type every renderer and measurement must handle |
| Layout only in the renderer, from the original verses | No model change | The renderer must regroup sections across the song; sequences, pagination and annotations would need special cases |
| Estimate chord positions for verses without chords (by syllables) | Every verse aligned | Unreliable; wrong positions are worse than none |
| Repeat the block at every verse position | Song order unchanged | Longer than the plain song; the point is to save room |
| Separate boolean next to #518 | Smaller change | Two options that exclude each other |
| Default as a personal setting synced with the account (#1493) | The same on every device | A phone and a large tablet need different layouts; columns and font size are device settings for the same reason |
| Keep *all* / *not stacked* of existing overlays as choices (#1493) | No marks in the synced data | Every existing overlay would ignore the default, although almost none of them was chosen |
| Choruses as a fourth value of *chords in verses*, or one multi-select of verses and choruses (#953) | One control | Stacked choruses combine with every verse choice, *first verse only* and *stacked verses* exclude each other |

## Consequences

- Stacked songs are shorter, but the musician reads back up to the block for
  later verses; the song map and sequences still name the shown parts.
- Mid-word chords split the word into two columns, which can leave a gap
  inside the word; a hyphen centred in the gap joins the syllables (#532).
- Lines that are not stacked join such syllables the same way, but only
  where the chord leaves a gap with room for the hyphen, so no line gets
  wider (#1542). The song PDF prints both hyphens (#1547).
- Wrapped columns of a long line continue without verse numbers.
- Every new renderer or exporter of parsed songs must handle `StackedLine`
  (the sealed `Line` type makes this a compile error).

## Decision log

- 2026-11-19: Proposed with #521 after the owner chose: verses without chords
  join unsplit, the block replaces the first verse, annotations follow their
  line, one choice with three values replacing #518's boolean.
- 2026-11-19: Accepted by the owner (#521, #531).
- 2026-11-19: Owner decision (#532): where a chord splits a word of a verse
  (its cell ends and the next begins without a space), a hyphen joins the
  syllables, centred in the rest of the column as in hymnals (`A - mazing`),
  directly after the syllable when the column is just as wide; its width
  counts towards the column width in the layout measurement.
- 2026-11-23: Proposed with #953 after the owner chose an independent tick
  for choruses next to the verse choice: choruses whose words change are
  stacked like verses (decision 8), and a section with the same lyrics as an
  earlier one of its group adds no row (also for verses, decision 3).
- 2026-11-23: Extension for choruses (#953) accepted by the owner.
- 2026-12-04: Proposed on the owner's request for a device-wide default
  (#1493): decision 9. The scope (device, not synced) and the reading of
  existing values as no choice are the agent's proposal.
- 2026-12-04: Decision 9 (#1493) accepted by the owner as proposed.
- 2026-12-05: Owner decision (#1542): lines with chords that are not
  stacked join the syllables of a word split by a chord with a hyphen too
  (`wür - dig`), also in the song PDF (ADR-0074). The agent's proposal,
  implemented with it: only where the chord is wider than the syllable and
  the gap has room for the hyphen (0.1 of the font size on each side), so
  the layout measurement is unchanged, and not where the text has a hyphen
  or punctuation at the split.
- 2026-12-05: Owner decision (#1547): the song PDF prints the hyphen of
  stacked rows too (#532), centred in the rest of the column, its width
  counting towards the column width.
- 2026-12-20: Owner request (#1913): sections that differ a little are
  stacked, so songs need no placeholder lines or chords that are wrong in
  the plain view (decision 3, 5, 6): extra lines at the end, and extra
  chords when one line's chords are in the same order in the other's (at
  least half of them; the limit is the agent's proposal). The owner chose
  the mark of such a chord: in parentheses with the verse numbers
  subscript and with a full stop like the row numbers, `(A/C#)₂.`.

## Open points

- Line width on small tablets: padding and the column of verse numbers make
  lines wider; to be checked on a real device.
