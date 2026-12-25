# ADR-0006: Personal adjustments as overlays

- **Status:** Accepted
- **Date:** 2026-11-14

## Context

Band members need different views of the same song: the guitarist plays with a
capo, the horn player needs a transposed key (e.g. B♭ instrument), the singer wants
lyrics only, the bass player prefers Nashville numbers. There are also personal
notes ("solo here", "come in after 4 bars"). If these changes were made directly in
the shared ChordPro text, conflicts would arise and the text would become unusable
for everyone else.

## Decision

Personal adjustments are stored as an **overlay** and applied at render time.
The shared ChordPro text is **never modified** by them.

Layers (applied in this order):

1. **Song** (ChordPro, shared) – original key
2. **Set item** (shared, set by an admin) – e.g. "tonight −2 semitones", or a
   different song sequence for this set
3. **Personal overlay per song** – transposition/capo, instrument transposition,
   text notes, font size, optionally Nashville display for this song
4. **Personal device settings** – display mode (lyrics + chords, lyrics only),
   chord notation (international/German, ADR-0003), Nashville display, theme
   (light/dark), number of columns, UI language (ADR-0008)

Overlays (layer 3) are synced with the user account so they are available on a new
device (phase 2); layer 4 stays local per device.

Notes are **text notes** anchored to a line or section. **Freehand annotations**
(stylus drawing) are not part of this decision and will be addressed later in a
separate ADR.

Overlays apply to ChordPro songs only. For PDF attachments (ADR-0009) only the font
size/zoom setting is relevant.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Overlay** (chosen) | No conflicts, original stays clean, everyone has their own view | Renderer must combine layers |
| Personal copy of the song | Simple | Changes to the original (corrections) no longer arrive |
| Everything in the shared song | No additional model | Conflicts, unusable for others |

## Consequences

- The renderer receives a `RenderContext` object (total transposition, capo, display mode, notation, Nashville, notes) instead of just the song.
- Notes are anchored to a line/section; if the song changes, a note may become "orphaned" – it is then shown at the end of the song instead of being discarded.
- The overlay model must be extensible so that freehand annotations can be added later without a migration of existing overlays.

## Decision log

- 2026-11-14: Overlay model accepted. Freehand annotations are postponed to a later phase. A dedicated chords-only display mode is not planned.
- 2026-11-14: The key is chosen from a dropdown of the twelve keys (or semitone offsets for songs without a key). In a set – in the set list and in live mode started from a set – the chosen key is stored on the **set item** (layer 2); the song itself is never changed. Outside a set, the dropdown sets the personal transposition (layer 3).
- 2026-11-14: The personal capo distinguishes "as written in the song" (`{capo}`, default) from an explicit fret including "no capo" (ADR-0012).
- 2026-11-15: The song sequence (`{x_sequence}`, ADR-0012) can be overridden per **set item** (layer 2, column `set_items.sequence`, database schema 3, same syntax; null = as in the song). It is edited in the set list and shown in the set list and in live mode started from the set, marked as set-specific; the song itself is never changed. Opening the song on its own shows its original sequence.

- 2026-11-15: Overlays belong to a person and are synced with the account (phase 2): see [ADR-0020](0020-overlays-per-user.md).
- 2026-11-17: **ADR-0025** (accepted): a band arrangement layer between song and set item
  (key as transposition, sequence and tempo per band and song). Set item transposition
  becomes relative to the band's key; personal overlays stay on top.
- 2026-11-17: Band arrangement layer implemented (#221, ADR-0025): set lists, live mode and the songs tab apply song → band arrangement → set item → personal overlay.
- 2026-11-17: The live view (ChordPro text or one of the song's PDF attachments, ADR-0009) can also be chosen in the **set list**, with a dropdown per song that has a choice (#219). Unlike the key and the sequence (set item, band arrangement), it stays a personal adjustment (layer 3, `personal_overlays.live_view`, synced with the account per ADR-0020), not a set item field: it applies to the person and the song in every set. The song screen, the set list and live mode share one fallback rule (`livePdfFor`): a chosen attachment that no longer exists falls back to ChordPro, a song without ChordPro content to its first PDF.
- 2026-11-17: Owner decision (#233): on the song screen the personal adjustments (key, capo, font size, Nashville, notes) and the attachments (with the choice of the live view) are no longer shown above the song but in **side panels** (end drawer) behind their own app bar icons, like the band arrangement (ADR-0025). The personal icon shows a dot while the song is shown differently from how it is written (transposition, capo, font size, Nashville); the attachments icon shows their number. Songs without ChordPro content keep their attachments above the song, as they are its content. "Edit ChordPro" moves into the overflow menu.
- 2026-11-17: Owner decision (#237): in the set list the live view is chosen with a small **icon button** per song instead of the dropdown: a text or PDF icon shows the current choice (named in its tooltip together with the scope) and opens a menu with all choices. It is still shown only when there is a choice. The rows keep only the key and the drag handle next to it; the set sequence and "Remove from set" (and, for pauses and texts, "Edit") move into a ⋮ menu per row. Songs without ChordPro content get no key picker, as transposing a PDF does nothing.
- 2026-11-17: **ADR-0027** (accepted, #328): layer 4 is split into **4a personal settings** (instrument, voice, notation, Nashville, chord style, display mode, chorus repeat, diagrams, set progress, theme, accent colour, language, drummer preferences), which belong to a person and are synced with the account like overlays, and **4b device settings** (font size, columns, auto-fit, page turn, live appearance, server URL, sync mode, click volume, latency compensation), which stay local per device. The statement above that layer 4 stays local per device applies to 4b only.
- 2026-11-18: Freehand annotations decided in [ADR-0032](0032-freehand-annotations.md): a separate personal part of layer 3, anchored to source lines (ChordPro) or PDF pages, stored outside the overlay row and merged per stroke.
- 2026-11-19: New layer 3 field **chords in the first verse only** (#518, `personal_overlays.first_verse_chords_only`, schema 17; `first_verse_chords_only` in the server overlay's `data`, no server migration): verses often share their chords, so on small screens later verses show the lyrics alone. Verses are the sections with the verse role (ADR-0033); in every verse after the first one shown (after the set or band sequence), lyric lines lose their chords and lines of chords only are left out; source lines are kept, so freehand annotations stay anchored, and the layout fingerprint records the option (ADR-0032). Applied as a transformation of the parsed song (`firstVerseChordsOnly` in the `chordpro` package) in the song view and live mode; a chip in the personal panel, disabled for songs without later verses with chords, and a toggle button in the live mode control bar (next to the annotation buttons, in the extra row on phones), shown only for such songs or while the option is on; counts as an adjustment (dot, reset). The ChordPro text is never changed.
- 2026-11-19: **Chords in verses** (#521, [ADR-0040](0040-stacked-verses.md), accepted): the boolean of #518 becomes one choice with three values, *all* / *first verse only* / *verses stacked* (`personal_overlays.verse_chords`, schema 18; schema 17 rows with `first_verse_chords_only` become `first`, the column is dropped; `verse_chords` in the server overlay's `data`, `first_verse_chords_only` still read from older data, no server migration). The layout fingerprint records the choice (`verses`, reading the older `verse1`). In the personal panel a chip opens a menu with the three choices, in the live mode control bar an icon button does the same; choices that change nothing are disabled, the current one stays selectable.
- 2026-11-19: New layer 3 field **keyboard program** ([ADR-0039](0039-midi-program-change.md), #561): `personal_overlays.midi` (schema 19), on the server the separate field `overlays.midi` instead of a key in `data`, so older clients keep it.
- 2026-11-19: Owner decision (#600), revises the overflow menu part of #233: editing is a key function, so **Edit ChordPro** gets its own pencil button as the first app bar action of the song screen, set apart from the panel buttons by a vertical divider; both are shown only to people who may edit the song. The separate ChordPro problem warning merges into it as a badge with the number of problems; a tap then opens the editor at the first problem (ADR-0003, #314). Edit title, export, copy to band and delete stay in the overflow menu.
- 2026-11-20: Accepted (#698, [ADR-0026](0026-drummer-mode.md)): new layer 3 fields for the click of the drummer mode, the **grouping** of an odd meter (overrides `{x_time_grouping}`) and the **subdivision** (off, eighths, sixteenths, triplets; overrides the personal setting), in the overlay's `data` on the server. Accepted by the owner on 2026-11-20 and implemented in #698 (`personal_overlays.click_grouping` and `click_subdivision`, schema 27; `click_grouping` and `click_subdivision` in the server overlay's `data`, no server migration; part of the backup archive); they count as an adjustment (dot, reset).
- 2026-11-28: Personal data the server refuses for good stays on the device (#1264, ADR-0004): freehand annotations and personal settings the server does not take are kept on this device as they are and not sent again; the person is told once. Personal adjustments (layer 3) are still undone to the server's version (#1260).
- 2026-12-02: Owner decision (#1406), revises "personal overlays stay on top" of ADR-0025 for the key: in a set (and wherever the band's key applies) the personal transposition is ignored, so the band plays in one key; the personal capo and every other personal adjustment still apply.
- 2026-12-04: Accepted by the owner (#1493, [ADR-0040](0040-stacked-verses.md) decision 9): **chords in verses** and **stacked choruses** get a default in the device settings (layer 4b). `personal_overlays.verse_chords` and `stacked_choruses` are nullable (schema 47): null follows the device, a value is the choice of the song. The former values of every overlay (*all*, *not stacked*) count as no choice; a choice of them is marked in the synced data and in archives.
- 2026-12-04: Owner decision (#1501): new layer 3 field **chord diagrams shown or hidden** for a song (`personal_overlays.diagrams`, schema 48; `diagrams` in the server overlay's `data`, no server migration; part of the backup archive). Null follows the personal setting *Chord diagrams* (layer 4a) and the song's `{diagrams}` (ADR-0012); a choice wins over both, and choosing what they show anyway is stored as no choice. Shown diagrams stand where the song or the setting puts them, at the top when neither names a position. It applies wherever the personal adjustments apply (song screen, live mode, song PDF). It is chosen in the **More menu (⋮) of the live mode control bar**, with one entry *Show chord diagrams* / *Hide chord diagrams*, not a button of its own: it is used once per song in rehearsal, not on stage, and the bar is full; the menu is shown for it even without projection and mistake reports. The personal panel of the song screen has the same choice as a chip; it counts as an adjustment (dot, reset). Both are offered only for songs that have diagrams (or chord tones) to show for the person's instrument, and always to take a choice back.
- 2026-12-06: Owner decision (#1578): new layer 3 field **white margin of PDFs cut off or kept** in live mode for a song (`personal_overlays.crop_pdf`, schema 51; `crop_pdf` in the server overlay's `data`, no server migration; part of the backup archive). Null cuts the margin off, the default; false keeps it. Like the live view it is chosen in the attachments of the song and does not count as an adjustment (no dot, not reset). Details in ADR-0009.
- 2026-12-08: New layer 3 field for the click of the drummer mode (#1666, [ADR-0026](0026-drummer-mode.md)): the **accent on the 1** (on, off; null = the personal setting), `personal_overlays.click_accent` (schema 54) and `click_accent` in the server overlay's `data`, no server migration; part of the backup archive; it counts as an adjustment (dot, reset).
- 2026-12-10: New layer 3 field for live mode (#1714, [ADR-0082](0082-live-note-space.md)): the **space for notes** below the sequence (none, small, large; null = the personal setting), `personal_overlays.note_space` (schema 56) and `note_space` in the server overlay's `data`, no server migration; part of the backup archive.

## Open points

- None.
