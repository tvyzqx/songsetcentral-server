# ADR-0012: Full ChordPro specification support

- **Status:** Accepted
- **Date:** 2026-11-14
- **Extends:** ADR-0003 (ChordPro as source format)

## Context

ADR-0003 defined a subset of ChordPro 6. Songs from other tools (SongSelect, OnSong,
SongBook Pro, the ChordPro reference implementation) use much more of the
[specification](https://www.chordpro.org/chordpro/chordpro-directives/), e.g. `{transpose}`,
grids, conditional directives, markup, chord diagrams and delegated environments. The
whole specification must be supported.

The specification states that directives are "a friendly request" to the formatter: the
semantics are defined, the appearance is up to the program. setDING is a screen-based
live app, not a PDF formatter, so page-oriented directives are mapped to the screen
layout (ADR-0007) where this makes sense.

## Decision

All directives of the specification are **parsed**; each one is **rendered or applied**
as listed below. The ChordPro source stays the single source of truth (ADR-0003).

### Coverage

| Area | Directives / features | Support in setDING |
|---|---|---|
| Syntax | `name: value`, `name value`, attributes `key="v"`/`key='v'`, labels with `\n`, `#` remarks, `x_…` custom directives | Full; `x_` directives are ignored silently |
| Preamble | `new_song` / `ns` | A file with several songs is imported as several songs |
| Meta-data | `title`, `sorttitle`, `subtitle`, `artist`, `sortartist`, `composer`, `lyricist`, `arranger`, `copyright`, `album`, `year`, `key`, `time`, `tempo`, `duration`, `capo`, `tag`, `meta` (any name, multiple values) | Full; `sorttitle`/`sortartist` for sorting, `tag` for search and filter |
| Metadata in texts | `%{name}`, `%{name\|true\|false}`, `%{name=value\|…}`, `%{}`, `.1`/`.-1`, escapes; `key_actual`, `key_from`, `_key`, `instrument`, `user`, `today` | Full in comments, labels and titles |
| Formatting | `comment`/`c`, `highlight`, `comment_italic`/`ci`, `comment_box`/`cb` | Full |
| Markup | Pango subset: `<span …>` (font, size, style, weight, colours, underline, overline, strikethrough, rise), `<b> <i> <u> <s> <sub> <sup> <big> <small> <tt>`, `<strut/>` | Full in lyrics, chords, comments and labels; `href`/bookmarks are ignored |
| Environments | `chorus`, `verse`, `bridge`, `tab`, `grid`, any `start_of_xxx`, `{chorus}` recall | Full; unknown environments are shown as lyrics |
| Grids | `shape`, cells, bar lines (`\|`, `\|\|`, `\|.`, `\|:`, `:\|`, `:\|:`, voltas), `.` `/` `~` `%` `%%`, margins, strums | Full, chords transposed |
| Delegated | `abc`, `ly`, `svg`, `textblock` | SVG and textblock rendered; ABC rendered as notation by setDING's own engraver (single voice, transposable); Lilypond: a lead-sheet subset is converted to the ABC model and drawn by the same engraver (melody, chord names, lyrics, transposable); anything outside the subset is shown as source with a notice |
| Images | `image` with `src`, `width`, `height`, `scale`, `align`, … | Images are **attachments** of the song (like PDFs, ADR-0009), found by file name |
| Chord diagrams | `define`, `chord`, `diagrams` | Diagrams for the instrument chosen in the settings; built-in chord library plus `define`/`chord`; optionally with the chord tones as note names |
| Transposition | `transpose` (`+n`, `-n`, `s`/`f` suffix, cancel, modulation mid-song) | Full; combined with set and personal transposition (ADR-0006) |
| Key and capo | multiple `key` (modulation), `capo` | Nashville numbers follow the current key; a song `capo` means chords are shapes, the sounding key is key + capo |
| Chords | Strict and relaxed parsing, `[*annotation]`, Dutch/German note names (`Bes`, `Fis`, `H`), Roman and Nashville chords in the source | Full; Roman/Nashville chords are not transposed |
| Fonts, sizes, colours | `textfont/size/colour`, `chord…`, `chorus…`, `label…`, `tab…`, `grid…`, `title…`, `footer…`, `toc…` | Applied to the following lines; font families mapped to `serif`/`sans`/`monospace`; sizes relative to the live font size |
| Output | `columns`, `column_break` | `columns` limits the live columns; `column_break` forces a new column |
| Output (page) | `new_page`, `new_physical_page`, `pagetype`, `titles`, `grid`/`no_grid` | Parsed; `new_page`/`new_physical_page` act like `column_break`; the others have no effect on screen |
| Conditional | `directive-selector`, `-selector!` | Selected by **instrument** and **user name** from the settings, then by metadata |

### New settings

- **Instrument** (guitar, ukulele, violin, bass, keyboard, vocals, drums, or free text) and **user name**,
  used for conditional directives and chord diagrams; with a bass the number of
  strings, with a violin double stops or full chords.

### Phases

1. Parser core: generic directives and attributes, conditionals, `new_song`, metadata
   (multiple values, substitution), `transpose`, key changes, capo, chord parsing.
2. Rendering: markup, fonts/sizes/colours, grids, labels, `columns`/`column_break`.
3. Settings (instrument, user name), import of multi-song files, tags and sort fields.
4. Chord diagrams with built-in library (guitar, ukulele).
5. Images as attachments, SVG, textblock, ABC.

Each phase is a separate branch and merge (ADR-0010).

## Consequences

- The `chordpro` package grows considerably; its tests use own example files per area.
- The layout measurement for live mode (ADR-0007) must cover the new elements (grids,
  images, diagrams, markup sizes).
- ADR-0003's "chord diagrams are not displayed" is superseded by this ADR.
- Attachments (ADR-0009) are extended from PDFs to images.

## Decision log

- 2026-11-14: Full ChordPro support required. Chord diagrams with built-in library and
  `define`; SVG and textblock rendered, ABC as notation, Lilypond as source; images as
  attachments; new settings for instrument and user name.
- 2026-11-14: Phase 1 (parser core) done.
- 2026-11-14: Phase 2 (rendering) done: markup in lyrics, chords, comments and labels;
  font/size/colour directives (absolute sizes relative to 12 pt); grids laid out in cells
  (cell width from the widest single chord, several chords per cell may spill into the
  next cell); `{columns}` fixes the live column count when the column setting is
  automatic; `{column_break}`/`{new_page}` start a new column when more than one column
  is shown. Layout measurement covers all of these.
- 2026-11-14: Phase 3 done: settings for instrument (presets guitar, ukulele, bass,
  keyboard, vocals, or free text) and user name drive conditional directives; files with
  `{new_song}` are imported as separate songs; `{sorttitle}` sorts the library and `{tag}`
  values can be filtered (case-insensitive). Database schema 2 stores sort fields and
  tags and a personal capo that can be "as in the song".
- 2026-11-14: Phase 4 done. The open point on the chord library is decided: fingerings
  are **generated** from the chord tones (no external chord data, no licence question).
  The generator searches playable fingerings within 12 frets (all required tones, lowest
  note = root or slash bass on guitar and bass, low positions, open strings, at most four
  fingers incl. barre); the ukulele (re-entrant tuning) allows inversions; keyboard
  diagrams highlight the chord tones. `{define}`/`{chord}` shapes are used when the chord
  is shown as written (also `copy`, `display`, `diagram off`); transposed chords get
  generated fingerings. A new setting shows the diagrams of all chords at the top or the
  bottom (default off); the song's `{diagrams}` wins.
- 2026-11-14: Phase 5a done: images (PNG, JPG, GIF, WebP, SVG) can be attached to a song
  and are found by `{image}` via their file name; images in an imported ZIP are attached
  automatically when a song refers to them. Image sizes are read from the file headers
  (1 font unit = 20 px, 12 pt; `width`/`height` in points or percent, `scale`, `align`)
  and images shrink to the column width. `{start_of_svg}` and `{start_of_textblock}`
  (`flush`, `align`, `textsize`, `padding`) are rendered; Lilypond is shown as source with
  a notice. ABC follows in phase 5b.
- 2026-11-14: Phase 5b done. The open point on ABC is decided: no external library (none
  works offline on all platforms without a web view); BandChords has its own ABC parser
  (`chordpro` package) and engraver: header fields, keys and modes, notes with
  accidentals (shown according to key signature and measure), durations, broken rhythm,
  tuplets, ties, chords, rests, bar lines, repeats, voltas, chord symbols, annotations,
  inline key/meter changes and `w:` lyrics, single voice. Lines break at bar lines to fit
  the column; the tune follows the set and personal transposition. Multiple voices,
  slurs and decorations are not drawn. All phases of this ADR are done.
- 2026-11-15: BandChords extension `{sequence: C, V1, PC, C x2, B}` (also written
  `{x_sequence}` for portability) holds the song sequence (arrangement). It is metadata
  (`%{sequence}` works) and is shown as small chips below the subtitle in the song view,
  the editor preview and live mode, with the full part name as tooltip. Recognised
  abbreviations (case-insensitive, English and German): I/Intro, V/Vs/S/Str/Verse/Strophe,
  PC/Pre/PR/Pre-chorus, C/Ch/R/Ref/Chorus/Refrain, PoC/Post-chorus, B/Br/Bridge,
  Int/Zw/Interlude, Inst/Instrumental, Solo, T/Tag, O/Out/End/Outro; optional number
  (`V2`) and repeat (`C x2`, `2x C`, `C (2x)`); unknown codes are shown as written. Other
  ChordPro tools treat `{sequence}` as an unknown directive.
- 2026-11-15: Custom directives follow the ChordPro specification and start with `x_`
  (the specification never defines `x_` directives and asks tools to ignore unknown
  ones). The song sequence is therefore `{x_sequence: …}` only, available as
  `%{x_sequence}`; `{sequence}` and `{x_bandchords_sequence}` are no longer recognised.
  Future BandChords extensions use the `x_` prefix as well.
- 2026-11-15: The song sequence is edited in a dialog (song editor: Song info → Song
  sequence; set list: per set item, ADR-0006) by tapping the parts that exist in the song.
  The parts are derived from the sections: the label (`Verse 2`, `Pre-Chorus`, `Refrain`,
  comment headings) or the section type, numbering unlabelled repeats (`V1`, `V2`);
  unknown labels are kept as written. Tapping the same part twice in a row gives a repeat
  (`C x2`). Free text editing stays available.
- 2026-11-16: The main metadata (title, artist, key, capo, tempo, time signature) can be
  edited in a "Song details" form in the song editor (#189). The form only rewrites the
  directives in the ChordPro text (ADR-0003): existing ones are changed in place, keeping
  their form (`{t: …}`, `{meta: key …}`), missing ones are added to the header and
  cleared fields remove their directive. Only the first song of a file is affected.
- 2026-11-16: In the song details form, key and capo are dropdowns as in the song view
  (#193): no key plus the 12 major and 12 minor keys, shown in the chosen notation (B/H)
  and written in international notation; capo none or 1–9. An unchanged key keeps its
  spelling, and a value the dropdown does not offer is kept as an extra entry.
- 2026-11-16: Key and capo are shown as "Key: A, Capo: 3 (C)" in the song header, the
  capo menu of the song view and the capo dropdown of the song details form (#195, #199,
  #201). With the song's own `{capo}` the key is the one written (the chord shapes) and
  the sounding key follows the capo; with a personal capo (ADR-0006) the key is the
  sounding one and the shapes follow the capo ("Key: A, Capo: 2 (G)").
- 2026-11-17: The song details form also shows the song sequence (`{x_sequence}`) as
  coloured parts and opens the same sequence dialog as the set list (#241); the result is
  written on OK, an empty sequence removes the directive.
- 2026-11-17: The song list shows each song's sequence as compact coloured parts and the
  key as a badge in the chosen notation (#243). The raw `{x_sequence}` value is stored
  redundantly in `songs.sequence` (local schema 13) like key and tags.
- 2026-11-17: setDING custom directive `{x_time_grouping: 2+2+3}` (ADR-0026, #331): the
  grouping of an odd meter for the beat display and the click, kept as metadata. `{time}`
  is parsed into a meter (`Song.meter`, 4/4 when missing or unreadable): simple meters
  count the note value, compound meters (6/8, 9/8, 12/8) the dotted quarter, odd meters
  (5/8, 7/8, …) the eighth with accents from the grouping; a grouping that does not add
  up to the numerator is ignored. The first `{time}` applies.
- 2026-11-18: setDING custom directive `{x_link: URL | Label}` for song sources such as
  YouTube or Spotify recordings (#469). It can be repeated; the optional label follows
  the last `|`, so a URL without label may contain spaces. Kept as metadata in the
  ChordPro text (ADR-0003, no separate field or sync change), parsed into `Song.links`
  (only `http`/`https` URLs; a missing scheme gets `https://`; the service is detected
  from the host). The song view lists them in a "Sources" side panel and opens them
  outside the app (`url_launcher`); people who may edit the song add links there
  (`addSourceLink`). Not shown in live mode or on the printable set list.
- 2026-11-18: Grids are laid out like a table (#484): the n-th element of every row is in
  column n, each column as wide as its widest element; columns empty in every row stay
  narrow. This deviates from equal cells in the reference implementation, so that grids
  with many empty beats (e.g. converted SongSelect bar lines) stay compact. A grid wider
  than the available width is scaled down as a whole, keeping its columns aligned.

- 2026-11-21: Lilypond is drawn as notation for a subset (#725). LilyPond itself needs
  an external program (with Guile and Ghostscript) that does not run on tablets, and
  rendering on the server would break offline use and transposition (ADR-0001,
  ADR-0003). setDING therefore reads the common lead-sheet syntax itself
  (`parseLilypond` in the `chordpro` package) and converts it to the ABC tune model, so
  the ABC engraver draws it and it follows the set and personal transposition:
  `\relative`, `\fixed` and absolute pitches; Dutch, German and English note names;
  durations, dots and multipliers; rests, spacers and full-measure rests; chords
  `<…>` and `q`; ties, slurs and beams; `\key`, `\time` (4/4 and 2/2 as C and cut time,
  as LilyPond shows them), `\partial`, `\clef`, `\bar`, `\break`, `\cadenzaOn`;
  `\repeat volta` with `\alternative`, `\repeat unfold`; `\tuplet`/`\times`;
  variables; `\header { title }`; lyrics (`\addlyrics`, `\lyricsto`, first verse);
  chord names from `\chordmode`/`\chords`, placed above the note or rest that starts at
  the same time; text scripts `^"…"`. Bar lines are placed from the time signature,
  as LilyPond does (`|` is only a bar check). Layout settings (`\override`, `\set`,
  `\layout`, `\paper`, Scheme values), dynamics and articulations are ignored; grace
  notes are not drawn. Several voices or staves, `\transpose`, other note-name
  languages and unknown words make the parser give up, and the source is shown with a
  notice as before.
- 2026-11-21: setDING custom directive `{x_ccli: N}` for the CCLI song number (#777),
  kept as metadata (`%{x_ccli}`). The non-standard `{ccli}` and `{ccli_license}` of
  CCLI SongSelect files are no longer known metadata; on import `{ccli}` is renamed to
  `{x_ccli}` and `{ccli_license}` is removed (ADR-0011); the editor offers the same
  conversion for songs saved earlier.
- 2026-11-22: The user name setting is shown as the optional **voice or role** (#939): the instrument already matches selectors, so the field is only for voices or people; the readiness overview no longer reports it as missing, and an instrument entered there gets a hint.
- 2026-11-22: Bass with 4 or 5 strings (#940). A personal setting `bassStrings` (4 or
  5, synced like the instrument, ADR-0027) is shown when the instrument is a bass; the
  instrument name stays `bass`, so conditional directives are unchanged. A 5-string
  bass is tuned B-E-A-D-G. Generated bass fingerings play the lowest note (root or
  slash bass) and the chord's fifth (also a diminished or augmented one) on adjacent
  strings and mute the strings below *and* above them; before, the guitar rule "mute
  only low strings" moved them up the neck. `{define}` shapes are used only when
  their string count matches.
- 2026-11-26: setDING custom directive `{x_ccli_footer: …}` for the SongSelect terms-of-use line. `{footer}` is not defined by the ChordPro specification (only `footerfont/size/colour`), so it is no longer known metadata or offered by autocompletion; on import and with the editor's SongSelect hint it is renamed to `{x_ccli_footer}` like `{ccli}` (ADR-0011).
- 2026-11-26: Autocompletion suggests only the specification's spelling `…colour` of the colour directives; the American `…color` (e.g. `textcolor`) is not defined by the ChordPro specification and is no longer suggested. The parser still reads it, so existing songs keep their colours.
- 2026-11-28: Images for `{image}` are synced like PDF attachments (owner, #1227,
  ADR-0009): the server accepts PNG, JPEG, GIF, WebP and SVG (by content), at most 1 MB
  each and counted toward the organization's storage (ADR-0070), so `{image}` finds the
  image on every device of the band. SVG is drawn only with `flutter_svg` (no scripts,
  no web view); the server serves an SVG as a protected download in a sandbox.
- 2026-11-30: Unambiguous song sequence codes (owner, #1377). `I`, `Int` and `Inst` were
  easy to mix up, so only verse, chorus and bridge keep a one-letter code (`V`, `C`, `B`);
  every other part is written as a short word: `Intro`, `PreC`, `PostC`, `Inter`, `Inst`,
  `Solo`, `Tag`, `Outro`, and the new parts Turnaround (`Turn`) and Breakdown (`Break`).
  These are the codes setDING writes (sequence dialog, song parts) and shows in the
  hint; the older codes (`I`, `PC`, `PoC`, `Int`, `T`, `O` …) are still read, so existing
  songs keep working.
- 2026-12-02: Long grid rows are split at bar lines (#1426, owner decision). A row of a
  grid section with **more than four bars** is a ChordPro conversion: it becomes
  `ceil(bars / 4)` rows of about equal numbers of measures, the longer ones first
  (8 → 4 + 4, 7 → 4 + 3, 5 → 3 + 2, 12 → 4 + 4 + 4). The bar line between two parts ends
  the one row and starts the next; a repeat or volta sign there is divided (`:|:` →
  `:|` / `|:`, `|:` → `|` / `|:`, `:|2` → `:|` / `|2`, `||` and `|.` → kept / `|`); the left
  margin stays on the first part, the right margin (e.g. `x2`) on the last; a strum row
  splits with the chord row above it, interleaved, and a chord row whose strum rows have
  another number of measures is left alone. The `shape` attribute is not changed (the
  layout follows the rows, #484). It is offered like the other conversions: a hint above
  the editor with *Split*, the *Convert* menu for the selection, and counted for the magic
  wand, *To do* and the song view (`findLongGridRows`, `splitLongGridRows`,
  `splitLongGridRowsIn` in `packages/chordpro`); the shared source only changes when
  someone converts. The song PDF splits rows that do not fit its column with the same
  `splitGridRow` of the package (#1425), which moved there from `song_pdf.dart`. Schema 46 counts the conversions of every song again.
- 2026-12-04: **Violin** as an instrument preset with chord diagrams (#1495), stored as
  `violin`. Standard tuning G-D-A-E (G3, D4, A4, E5). The owner decided that a diagram
  shows a full chord across all four strings, as on a mandolin, not a double stop or a
  map of the chord tones. The generator treats it like the ukulele (no muted string,
  inversions allowed); the diagram keeps the fret grid, a field being a semitone on the
  fretless fingerboard. Free-text instruments containing `violin`, `violon`, `geige` or
  `fiddle` get the same diagrams, a violoncello does not.
- 2026-12-04: **Chord tones** with the chord diagrams (owner, #1497). A personal
  setting `chordTones` (off by default, ADR-0027) adds the notes of the chord below
  its name in every diagram, e.g. `D F# A`: melody instruments and voices play
  fills, arpeggios and harmonies from the chord tones, not from a shape. The tones
  come from `chordToneNotes` of the `chordpro` package: from the root upwards, each
  spelled by its scale degree where a single accidental allows it (the third of D
  is F#, of Cm Eb), otherwise like the root; the bass of a slash chord comes first
  when it is not a chord tone. They are shown in the chosen notation (B/H) for the
  chord as played (transposition, capo), also above a `{define}` shape. An
  instrument without a diagram (vocals, drums, free text such as flute) then gets
  a diagram that is only the chord name and its tones. The tones appear where
  diagrams do (the setting or the song's `{diagrams}`, `{chord}` lines); the song
  PDF prints them too.

- 2026-12-04: **Violin diagrams: double stops on a fretless fingerboard** (owner,
  #1499). This replaces the decision of #1495 above ("a full chord, not a double
  stop", "the diagram keeps the fret grid"): a bow sustains two strings, and
  violinists read fingers, not frets. A personal setting `violinChords` (shown with
  the instrument violin, ADR-0027) chooses **double stop** (default) or **full
  chord**; the owner chose a setting over replacing the full chord.
  - *Double stop* (`doubleStopFor` in the `chordpro` package): two chord tones on
    adjacent strings in first position (open string to fourth finger). The pair
    names the chord as well as two notes can: the third (or what a sus chord plays
    instead) with the root, or with the seventh or sixth when the chord has one;
    thirds and sixths are preferred to fifths and seconds, low fingers and open
    strings to high ones, and one finger across two strings is avoided. The bass of
    a slash chord is left to the bass.
  - *Full chord*: the generated four-string fingering of #1495, unchanged.
  - *Fretless fingerboard* for both, and for four-string `{define}` shapes: no fret
    grid; the nut, faint guide lines where the fingers of first position fall (2,
    4, 5 and 7 semitones above the open string, like the tapes on a beginner's
    fingerboard), a dot exactly where the finger stops the string (so a low or high
    finger lies between the lines), the finger number below each stopped string
    (the `fingers` of a `{define}`, otherwise those of first position) and strings
    that are not played drawn paler. A shape in a higher position (`base-fret` > 1)
    shows four semitones from its base with the position number, without guide
    lines. The song PDF draws the same.
  - The cached layouts of live mode and the song screen are keyed by what the
    diagrams show (instrument family and chord tones), not only by the instrument
    name; before, changing such a setting kept the old diagrams.

- 2026-12-04: **Chord diagrams shown or hidden per song** (owner, #1501): a personal
  adjustment (ADR-0006, layer 3) wins over the setting and the song's `{diagrams}`:
  hidden, or shown where the song or the setting puts them, at the top when neither
  names a position (`diagramsPosition(…, choice:)`). Chosen in the More menu of live
  mode and in the personal panel of the song; screen and song PDF follow it.

## Open points

- ABC: multiple voices (`V:`), slurs and decorations are not drawn yet.
- Lilypond: only the subset above; several voices or staves, `\transpose`, grace notes,
  dynamics and further verses of lyrics are not drawn.
