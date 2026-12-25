# ADR-0003: ChordPro as source format, parsing in the client

- **Status:** Accepted
- **Date:** 2026-11-14

## Context

Songs are to be stored as ChordPro. The question is whether ChordPro is only an
import/export format (with a separate structured model internally) or the actual
source of truth. In addition, the chord display must suit German-speaking musicians
(H/B notation) and support the Nashville number system.

## Decision

### Source format

- **The ChordPro text is the single source of truth** for a song. It is stored and
  synced unchanged.
- Metadata (`{title}`, `{artist}`, `{key}`, `{tempo}`, `{capo}`, …) is extracted on
  save and stored in the DB **redundantly only** for search and sorting.
- **Parsing, transposition and rendering happen in the client** (own Dart package
  `chordpro`). The backend knows nothing about ChordPro and only stores text.
- Initially a **defined subset of ChordPro 6** is supported:
  - Meta directives: `title`, `subtitle`, `artist`, `key`, `tempo`, `time`, `capo`, `duration`
  - Environments: `start_of_verse`/`sov`, `start_of_chorus`/`soc`, `start_of_bridge`, `start_of_tab`/`sot`, `start_of_grid`
  - `chorus` (chorus recall), `comment`/`c`, `comment_italic`, `comment_box`
  - Inline chords `[Am]`, section labels
  - Unknown directives are **ignored but preserved** (no data loss).

### Chord notation

- ChordPro files are **always stored in international notation** (`B`, `Bb`).
- The **display notation is a device setting** (layer 4 in ADR-0006):
  - *International* (default): `B`, `Bb`
  - *German*: `H` for B, `B` for B♭
- This setting is **independent of the UI language** (ADR-0008).
- **Import:** When importing files written in German notation, the user can choose
  "file uses German notation (H/B)"; the importer converts the chords to international
  notation before saving. Without that option, `H` is accepted and interpreted as B.

### Nashville number system

- The renderer can display chords as **Nashville numbers** (scale degrees relative to
  the song's key, e.g. `1`, `4`, `5`, `6m`, `1/3`).
- It is a **display setting** (per device, optionally per song in the personal overlay).
- The key is taken from `{key}` (after set and personal transposition). If a song has
  no `{key}`, the setting has no effect and normal chord names are shown, with a hint.

### Not in scope

- **Chord diagrams** (guitar/ukulele fingerings, `{define}`) are not displayed.
  `{define}` directives are preserved in the source.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **ChordPro as source** (chosen) | Open, compatible with SongBook Pro, OnSong, ChordPro CLI; lossless import/export; easy to diff and version | Parser must handle malformed files robustly |
| Own JSON model, ChordPro only for import/export | Structured editing is easier | Round-trip losses, own lock-in |
| Parsing in the backend, client receives pre-rendered data | Less client logic | Contradicts offline-first, transposition would need the server |

Notation alternatives:

| Option | Pros | Cons |
|---|---|---|
| **Display setting B/H, storage international** (chosen) | Everyone sees their familiar notation, files stay compatible with other apps | Conversion on import of German-notation files |
| International only | Simplest | Unfamiliar for some German-speaking musicians |
| German only | Familiar for German speakers | Confusing for English-speaking users, incompatible files |

## Consequences

- High testing effort for the parser (unit tests with real ChordPro files as fixtures).
- Transposition and Nashville conversion share a chord model (root, quality, extensions, bass note) in the `chordpro` package; notation (international/German) is applied only at render time.
- Section labels without an explicit label (e.g. a plain `{start_of_chorus}`) are rendered with a localized default label ("Chorus" / "Refrain", see ADR-0008).
- The editor in the app is a text editor with live preview. In the preview's chord mode, **chords only** are set, changed, moved and deleted directly (#1865); lyrics, sections and directives are edited in the text, so there is no WYSIWYG editor and the ChordPro text stays the single source of truth: every change of the chord mode is a small edit of the text (`chord_edit.dart` in the `chordpro` package). The text editor shows chords in international notation, as stored; the preview and the chord bar use the chosen notation.
- The `chordpro` package also provides **source positions** (`highlightChordPro`) for syntax highlighting in the editor. The tokenizer follows the parser's rules (directive names, selectors, sections), so editor and parser agree; it is tolerant of incomplete input while typing. Bracket matching (`matchBracket`) and autocompletion (`completeChordPro`) in the editor build on these tokens; the directive suggestions come from the parser's own name tables (`chordProDirectives`). Line and chord editing commands (`moveLines`, `moveChords`, `duplicateLines`, `deleteLines`, `toggleComment`) and the search (`findInSource`) are pure functions on the source and the selection in the same package.
- The parser stays lenient and never rejects a song. Before saving, the editor warns about places where it probably does not do what the author meant (`validateChordPro`: unclosed `{` or `[`, a delegated environment that is never ended, text after a directive on the same line, a `{key}` that names no key); the author can save anyway. Problems with an unambiguous repair can be fixed automatically from the warning (`fixChordProProblems`); the fix always produces spec-conformant ChordPro. The number of problems of each song is derived on the device like the search text (local column `chordpro_problems`, not synced): the import reports songs with problems and offers the automatic fix, and the song list, the song, the set and the set overview show a warning icon to people who may edit the song or prepare sets, never in live mode.

## Decision log

- 2026-11-14: ChordPro as single source of truth accepted.
- 2026-11-14: Display notation selectable (international B / German H), storage always international.
- 2026-11-14: Nashville number display is supported. Chord diagrams are not planned.
- 2026-11-14: Extended by ADR-0012: the whole ChordPro specification is supported, including chord diagrams (supersedes "chord diagrams are not displayed" and the subset listed above).
- 2026-11-16: The package also provides source positions for syntax highlighting in the editor (`highlightChordPro`, #35); the directive names are shared by parser and highlighter.
- 2026-11-16: The editor warns on save about unclosed brackets and environments (`validateChordPro`, #109); saving stays possible.
- 2026-11-16: The spelling of the chord suffix (standard, jazz, raised extensions) is a further display setting, see ADR-0022.
- 2026-11-17: A directive is a whole line, as in the specification ("lines that start with `{` and end with `}`") and the reference implementation; text after a directive (`{comment: Chorus} (a cappella)`) keeps the line a lyrics line. The editor highlights and reports it and offers a quick fix: plain text becomes `{comment_italic: …}` before the directive, chords, directives and remarks move to a line of their own (#309). The parser is deliberately not made tolerant, so files look the same in other ChordPro programs.
- 2026-11-17: Songs with ChordPro problems are visible outside the editor (#314): the import reports them and offers the automatic fix; a warning icon marks them in the song list, on the song, in sets and in the set overview for people who may edit the song or manage sets (never for members who can only read, never in live mode). The problem count is a derived local column, so songs arriving through the sync are covered.
- 2026-11-17: The editor gets line and chord commands (#361): move lines up/down (Alt+↑/↓), move chords through the lyrics (Alt+←/→, Ctrl+Option on Apple), duplicate/delete lines, toggle `#` comments, plus toolbar buttons for them and for undo/redo. The text operations live in the `chordpro` package (`editing.dart`).
- 2026-11-17: The editor gets a search bar (Ctrl+F, #368): all matches are highlighted in the source, the current one stronger; `findInSource` (case-insensitive, literal) is in `editing.dart`.
- 2026-11-17: Section environments get a subtle full-width background by type in the editor, with a coloured bar on the left (#371); `sourceSections` finds them from the highlighting tokens.
- 2026-11-17: Parsed lines, sections and delegated environments know their source line (`sourceLineOf`, kept outside the model in an `Expando`, so the model classes stay unchanged and const). Tapping the editor preview moves the cursor to that line (#372).
- 2026-11-17: The search bar can replace the current or all matches (#375, Ctrl+H, Cmd+Option+F on Apple); `replaceInSource` is in `editing.dart`, Replace all is one undo step.
- 2026-11-17: Selected text can be dragged with the mouse (#377): a layer above the text field takes the pointer only where the mouse presses on the selection (touch keeps the text field's own gestures); Ctrl/Alt copies, whole lines drop between lines (`dropText` in `editing.dart`). The editing buttons of the toolbar have a row of their own.
- 2026-11-17: Search and replace can match case exactly ("Aa" toggle, #379); the choice is kept while the editor is open.
- 2026-11-17: A preview tap goes to the tapped character (#381): the renderer marks each lyrics piece with its position in the line's text (`MetaData`), the editor maps it to the source column (`sourceColumn`, skipping chords and markup); a tapped chord puts the cursor before its `[`.
- 2026-11-17: Tapping a line number selects the line, dragging over the numbers selects several (#383), so lines can be moved, duplicated or deleted on a tablet without a mouse.
- 2026-11-18: Sections marked only with a heading comment such as `{comment: Verse 1}` (SongSelect) also get a background in the editor (#463). `sourceSections` now reads the source line by line with the parser's rules (a normal comment heading in an implicit paragraph, before any lyrics and after other comments only (#465), ending with the paragraph, before the next section or recall, or at an end directive); the heading words live in `section_heading.dart`, shared by parser and editor.
- 2026-11-20: Section labels are written in the attribute form `{start_of_verse: label="Verse 1"}` that the ChordPro specification recommends (#672). Everything setDING writes uses it (editor snippets, demo song, documentation); the parser still reads the short form `{start_of_verse: Verse 1}`. The short form is no problem (no warning, no save dialog); the editor shows a hint with **Convert** and the import offers **Convert labels** (`findLegacySectionLabels` / `convertLegacySectionLabels` in `section_labels.dart`; a legacy grid argument becomes `shape` and `label`).
- 2026-11-22: Extended by ADR-0055: the Nashville switch becomes a chord view *Chords* / *Nashville* / *Numerals*; Roman numerals are a further display of the scale degrees with the same scopes (device setting, per-song overlay) and the same key rule.
- 2026-11-22: Owner request (#933): a `{key}` without a value or with one that is no key (`{key}`, `{key: }`, `{key: Xyz}`) is a ChordPro problem (`invalidKey`), as the parser ignores it and the song has no key; not fixable automatically. A song without `{key}` stays valid (the key is optional in the specification) and gets a suggestion instead (ADR-0056). Existing songs are counted again by the schema 35 upgrade.
- 2026-12-10: Owner request (#1748): a chord in brackets that the app does not understand is a ChordPro problem (`unknownChord`), also when its root is understood but its suffix is not (`ChordSuffix`, ADR-0022), such as `[AB]` written for `[Ab]`; transposing and the chord views would show it unchanged. Special chords (`[N.C.]`, `[x]`), annotations, markup, optional chords in parentheses and names from `{define}`/`{chord}` are no problem. Not fixable automatically. Existing songs are counted again by the schema 58 upgrade.
- 2026-12-10: Owner request (#1751): a `{key}` that clearly does not fit the chords under it (up to the next `{key}`) is a ChordPro problem (`keyMismatch`), scored as in ADR-0056; the problem names the stated and the fitting keys, and the song's `{capo}` when the stated key is the sounding key of the fitting one (ADR-0012: with a song capo `{key}` names the key of the shapes). Per-chord warnings for chords outside the key were rejected (secondary dominants, borrowed chords and modulations are common). Not fixable automatically. Existing songs are counted again by the schema 59 upgrade. The example `personal-*.cho` gets `{key: G}` (G shapes, capo 2, sounding A).
- 2026-12-04: On phones (screen narrower than 600) the editor toolbar is one row that scrolls sideways, the editing buttons after the insert menus, instead of the wrapped rows that took a third of the screen (#1460). Tablets and the split view keep the wrapped rows with the editing buttons in a row of their own (#377).
- 2026-12-04: The editor's *Sections* menu starts in song order, Verse, Pre-chorus, Chorus, Bridge, so its shortcuts Ctrl+1 to Ctrl+4 are in sequence; the toolbar's chord button shows a note icon and "Chord" instead of "[ ]" (#1466).
- 2026-12-19: Owner request (#1854): the problems of `validateChordPro` are visible while editing, not only when saving. A chord that is not understood has the error background, the other places are underlined; the mouse over a marked place shows the explanation of the save dialog, and with the cursor in it (a tap on touch devices) the explanation is below the text, after a short delay so it does not flicker while a chord is typed.
- 2026-12-20: Owner decision (#1860): saving (button or Ctrl+S) keeps the editor open; the back arrow or Esc leaves it. Unsaved text is kept as a draft on the device (`song_drafts`, schema 64, per person and song, never synced), written a second after the last keystroke and when the app goes to the background, offered again when the song is opened and removed by saving or discarding. Saving over a song that the sync changed while the editor was open asks first. Saving automatically was rejected: half-finished text would reach the whole band.
- 2026-12-20: The preview follows the cursor of the editor (#1861): the line of the cursor is marked, and scrolled into view when it is not visible (`collectLines` of the annotations finds the rendered lines). A tap in the preview does not move it, as the tapped line is visible.
- 2026-12-20: The editor's toolbar is one row at every width, ordered by task (#1862, owner decision): undo, redo, *Chord*, *Section* and *Insert* menus with submenus, then *Song details*, search, *More* (move chord, lines, convert, replace) and the button that shows or hides the preview. It replaces the wrapped rows (#377) and the sideways scrolling row of phones (#1460); labels drop to icons when they do not fit. The *Song info* menu is gone: the song details form edits all of its fields. Wide screens remember the hidden preview per device; on phones the button replaces the Text and Preview tabs.
- 2026-12-20: The editor's conversion hints are one bar above the text instead of up to eight stacked ones (#1863): a single one shows its explanation and action as before, several are counted with *Apply all* (one undo step) and a list to apply or hide single ones. `EditorImprovement` holds icon, text and conversion of each kind.
- 2026-12-20: Chords move to the next syllable or word instead of by one character (#1864): `chordStops` in the `chordpro` package finds them by vowels and consonants, without a dictionary or language; a chord does not jump over another. Alt+Shift+←/→ (Ctrl+Option+Shift on Apple) and *One character left/right* keep the exact movement.
- 2026-12-20: The preview gets a chord mode (#1865, owner decision; replaces "a WYSIWYG editor is not needed" for chords): a tap on a syllable or chord selects it, the chord bar sets, changes or deletes the chord, dragging moves it, always to a syllable or word (`chordStops`). The bar lists the song's chords by use, then those of its key; the suggestions while typing stay alphabetical (#527). A chord dropped on another replaces it. The mode shows the key of the text.
- 2026-12-20: The editor copies the chords of a section to others (#1866, `copyChords` in the `chordpro` package): line by line onto the same syllable, the same word or the same part of the line, whichever the two lines allow. Existing chords are replaced after the dialog said so; annotations stay.
- 2026-12-20: The editor has an outline (#1867, `sourceOutline` in the `chordpro` package): a side panel lists sections and repeated choruses to jump to, move and duplicate them, each one undo step. Lines right above a section move with it, the empty lines between sections stay in place. A duplicated or new verse gets the next number when the verses are numbered.
- 2026-12-20: The editor shows a warning triangle with the number of problems (#1879) in the app bar, visible on every layout. It opens a side panel that explains them all; a tap selects the place in the text, and problems with a clear correction are fixed in one undo step.
- 2026-12-20: A new song starts with an empty editor instead of the template (#1868, owner decision): it offers to paste text from the clipboard (`songFromText` in the `chordpro` package places chords above the lyrics, headings and the title) or to begin with the template; typing right away works as well.
- 2026-12-20: The editor transposes the source for good (#1869, `transposeSource` in the `chordpro` package): the whole song with `{key}`, or the selection, as one undo step. Tabs, notation and chord definitions stay. Chosen keys of sets, bands and persons are offsets to the written key (ADR-0025), so they shift along; the dialog says so.
- 2026-12-20: Chords can stand in the gap between two words (#1887, owner feedback), in the chord mode, with the arrows and when copying: `chordStops(gaps: true)`. Such a chord is written with a space on both sides (`Grössi [G] dini`); taking it away takes its extra space along.
- 2026-12-20: The line of the cursor is highlighted in the text too, with its line number (#1888, owner feedback); not while text is selected.
- 2026-12-20: The settings of the editor (font size, closing brackets and sections) also open inside the editor, in a side panel next to the text (#1893, owner feedback), from the same widget as in the settings.

## Open points

- Should the ChordPro editor also offer input in German notation (converted on save)?
