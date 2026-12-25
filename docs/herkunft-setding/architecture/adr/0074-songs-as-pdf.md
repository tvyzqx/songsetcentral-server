# ADR-0074: Songs as PDF and a set list with songs

- **Status:** Accepted
- **Date:** 2026-11-30

## Context

The set list can be exported as a printable PDF (ADR-0013): one line per song with
title, key for the set and sequence. Bands also want the **songs themselves** on
paper or in one file: a stand-in when a tablet fails, a folder for a substitute
(ADR-0061), a file to send to a guest musician who does not use setDING, or a
print-out to practise from. Today the only song exports are the ChordPro file and
the song archive (ADR-0043); neither can be opened or printed without a ChordPro
app.

ADR-0013 already names this as a later use of the same generator: "song sheets
(chords and lyrics) as PDF". A song PDF is the building block; the set list with
the songs attached is the set list PDF followed by the song PDFs of its songs.
So the song export comes first.

Constraints and forces:

- Offline-first (ADR-0001): the PDF is created on the device, also on web (ADR-0018).
- ChordPro text is the single source of truth, parsed in the client (ADR-0003); the
  PDF shows what the app shows, including the features of ADR-0012 (sections,
  grids, tabs, comments, `{image}`, chord diagrams, ABC/LilyPond).
- The song is shown in the app by Flutter widgets (`app/lib/ui/render/`). They
  split the song into layout blocks (`buildSongBlocks`, `SongBlock`), measure them
  (`song_layout.dart`) and place them in columns (`columnBreaks`,
  `partitionColumns`). Widgets cannot be drawn into a `pdf` document.
- What is printed depends on layers: the shared song, the band arrangement and the
  set transposition (ADR-0025), and personal adjustments (ADR-0006), which are
  private. Chord style (ADR-0022, Nashville, Roman numerals ADR-0055/0059), stacked
  verses (ADR-0040) and the written-out chorus once (ADR-0058) are display options.
- Songs can have PDF sheet music attached, or consist of PDFs only (ADR-0009).
  The `pdf` package cannot import pages of existing PDFs. `pdfrx` (already used to
  show attachments) can: `PdfDocument.createNew`, `pages =` taking pages of other
  documents, `assemble()` and `encodePdf()`.
- Exports use one *Export …* dialog with a format choice (#870) and the message
  after a PDF export offers *Open* (ADR-0048).

## Decision

1. **Song PDF in the client with the `pdf` package**, vector text with the embedded
   Noto Sans of ADR-0013 (plus a monospaced font for tabs and grids if needed).
   No rasterized widgets.
2. **One layout model for screen and paper.** The PDF renderer consumes the same
   `SongBlock`s from `buildSongBlocks` and the same column logic as the widgets; it
   only measures and draws with the `pdf` package. The block model and the column
   logic are kept free of Flutter widgets (moved out of the widget files where
   needed) so both renderers share them. `docs/examples/feature-showcase.cho` is
   rendered to PDF in a test, and its text is checked, so a new ChordPro feature
   cannot reach the screen without reaching the PDF.
3. **What is printed:** the song **as the set or band shows it to the band**: shared
   song, band arrangement, set transposition and set sequence when exported from a
   set; shared song and band arrangement when exported from the song list. Chord
   style and stacked verses follow the exporting person's display settings;
   repeated parts are printed once (§11). **Personal adjustments and freehand annotations are not
   printed** by default; an export option *With my adjustments* adds the personal
   overlay for one's own use.
4. **Page setup for every PDF export** (owner decision, 2026-11-30): the *Export …*
   dialog lets people choose the **paper size** (A4, A5, Letter; **A4 by default**)
   and the **orientation** of every PDF it makes, also of the set list PDF of
   ADR-0013. Defaults: the **set list in landscape**, **songs in portrait** (owner
   decision, 2026-12-07, #1650; portrait for both lasted from #1648 to #1650). When
   the songs are attached to the set list (§7), the set list and the songs each
   have their own orientation in the same file (one paper size). The last choice
   is remembered on the device per kind (set list, songs). Layouts follow the page:
   the set list fits its font to the page width and height, songs choose one or two
   columns from the page. The set list always stands in **one column**, in portrait
   and in landscape (owner decision, 2026-12-07, replacing the two columns in
   landscape of 2026-11-30): a row has the whole page width, the title column is as
   wide as the longest title and the sequence gets the rest. The font is the
   largest at which the set fits on one page and no title or sequence wraps; when
   no size keeps every row on one line, the largest that fits on one page; a set
   too long for one page at the smallest size continues on further pages.
5. **Layout:** black on white. A header with title, artist, key for
   the set, tempo, time and sequence; the body in one or two columns (two when the
   song then fits on one page, as in live mode's fit); the font size fitted like live
   mode, the largest size up to about 14 pt at which the song fits on one page, never
   below about 9 pt, longer songs continuing on further pages; the title repeated
   at the top of further pages; page numbers in the footer (§10). Every PDF uses the same
   section style, the classic one: no background, a vertical bar at the chorus only;
   the exporting person's song display (ADR-0033) does not apply (owner decision,
   2026-11-30, replacing "sections keep their styles in greyscale").
6. **Song export:** a new format **Song as PDF** in the *Export …* dialog of one or
   several songs; several songs become one PDF, one song per new page, with PDF
   bookmarks (outline) per song.
7. **Set list with songs:** the format *Set list as PDF* gets an option **Attach
   songs**. The set list page comes first, with the page number of each song; then
   each song of the set in set order, starting on a new page, with its key and
   sequence for the set. Markers stay in the set list only. Bookmarks per song.
8. **No sheet music** (owner decision, 2026-11-30, replacing the first version of
   this point): PDF attachments are not appended to song and set PDFs, and songs
   with sheet music only are left out. Whoever needs the sheet music downloads the
   attachment and prints it separately. (Appending them with `pdfrx`'s `assemble`
   and `encodePdf` remains possible if the need comes up.)
9. **Not in the first version:** ABC and LilyPond notation print as a placeholder
   line naming the notation (the rendered image follows later); chord diagrams are
   printed; `{image}` images are printed.
10. **setDING footer and QR code** (owner decision, 2026-11-30): a small advert for
    setDING on every PDF export, always printed, no switch.
    - **Footer on every page**, because song sheets are passed on one by one:
      a hairline above one line of about 7–8 pt in grey, inside the page margin
      (about 5 mm). In the middle the setDING mark (`app/branding/mark.svg`, the
      bell in front of the set list, single-coloured, about as high as the text)
      and *Made with setDING · setding.app* in the exporting person's UI language,
      `setding.app` as a link annotation. On the right the page number *n / m*. On
      the left the song's copyright line (`{copyright}`, CCLI number) on song
      pages, the export date on set list pages. No brand colours (black on white,
      grey on paper).
    - **QR code on the set list page**, about 15 mm, bottom right above the footer,
      labelled *Open the set in setDING*. It holds the set's **share link** of
      ADR-0065 (`<SETDING_WEB_URL>/sets/<id>`, the server's own URL on self-hosted
      servers): band members scan the printed set list and the set opens in the app
      (App Link / Universal Link) or the web client; the link holds the ID only and
      grants nothing (#632). Sets of the local library have no share link; their
      QR code points to `https://setding.app`. No QR code on song pages.
    - The **web client's sign-in page** shows people who arrive through a set or
      song link a short hint *What is setDING?* with a link to the website, so the
      QR code also introduces setDING to guests without an account.
11. **Each part printed once** (owner decision, 2026-11-30): paper has no page
    turner and space counts, and the sequence in the header already shows the
    order. So in every PDF, independent of the personal switch of ADR-0058:
    - A section **written out again** with the same lines as an earlier section of
      the same role (ADR-0033: chorus, pre-chorus, bridge, …; same rules as
      ADR-0058 §3) is left out. `withoutRepeatedChoruses` in the `chordpro`
      package is generalized to all roles for this; a section that differs, even
      by one chord, stays.
    - A **`{chorus}` recall** prints as a one-line label (as *Repeated chorus:
      label* in live mode), not the lines again.
    - The **sequence** in the header is the set's, the band's or the song's
      (`{x_sequence}`). A song without one gets a sequence derived from the order
      of its sections in the source, including the parts left out and the
      recalls, so the order is never lost.
    - Sections outside the sequence are printed as they are (not dimmed, not
      expanded in sequence order).

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Own PDF renderer on the shared block model** (chosen) | Vector text, small files, sharp print, offline on every platform including web; testable by text; reuses blocks and columns | Drawing is written twice (widgets and PDF); drift possible, caught by the showcase test |
| Render the song widgets to images and wrap them in a PDF | One renderer, identical look | Raster output: blurry print, large files, no text search or copy; rejected in ADR-0013 for the same reasons |
| `printing` package with its widget-to-PDF bridge | Native print dialog | Still not Flutter widgets; second PDFium next to `pdfrx` (ADR-0013 open point) |
| ChordPro reference implementation (Perl `chordpro`) or a server-side renderer | Mature typesetting | Not offline, not on tablets, a server dependency against ADR-0001 |
| Set list with songs only, no song export | One feature less | The song PDF is needed anyway; a song export is useful on its own |

## Consequences

- Printing and sharing songs no longer needs a ChordPro app on the other side.
- A second renderer must be kept in step with the widgets; the showcase test and a
  rule in AGENTS.md (*ChordPro features*) make extending the PDF part of every
  ChordPro feature.
- Moving the block model and column logic out of the widget files is a refactoring
  of `app/lib/ui/render/` with its own tests.
- Every exported PDF carries the setDING footer; the set list carries a QR code
  that only works for people with access to the set.
- The website (both languages) gets a section on song and set PDFs with screenshots
  of the export dialog and a rendered page.

## Decision log

- 2026-11-30: Proposed (#1358), after the owner asked for the songs of a set as an
  attached PDF and suggested a song-level export first. Implementation issues: song
  PDF #1359, set list with songs #1360, sheet music #1361.
- 2026-11-30: Owner decision: paper size and orientation are chosen in the export
  of every PDF, A4 by default, the set list in landscape and songs in portrait by
  default (§4); this resolves the open point on the paper size. Implementation for
  the existing set list PDF: #1363.
- 2026-11-30: Owner decision: a setDING footer on every page of every PDF export,
  always printed, and a QR code with the set's share link on the set list page
  (§10); a hint on the web client's sign-in page for people arriving through a link.
  Implementation: footer and QR code on the set list PDF #1363, footer on songs
  #1359, sign-in hint #1364.
- 2026-11-30: Owner decision: every part is printed once in a PDF (§11): written-out
  repeats of any section role are left out, `{chorus}` recalls print as a label, and
  a song without a sequence gets one derived from its sections; replaces the
  personal switch of ADR-0058 for PDFs. Implementation in #1359.
- 2026-11-30: Owner answers to the open points: personal adjustments only with the
  export option *With my adjustments* (§3); one or two columns chosen automatically,
  no option (§5); sheet music included by default (§8); font size fitted to the page
  between about 9 and 14 pt (§5).
- 2026-11-30: Accepted by the owner (#1358).
- 2026-11-30: Owner decision during #1363: the set list fills two columns in
  landscape, because one column leaves too little height (16 songs already fell to
  12 pt, 20 songs took two pages). Implemented in #1363 with paper size,
  orientation, footer and QR code of the set list PDF.
- 2026-12-07: Owner decision (#1648): the set list is printed in **one column** in
  every orientation and in **portrait by default** (§4). In two columns a row had
  half the page width, so sequences wrapped onto two or three lines and the running
  order was hard to read. Portrait gives one column the height that was missing in
  landscape. The title column is sized to the longest title, the sequence gets the
  rest, and the font also shrinks until no row wraps. A page setup remembered on a
  device stays as chosen. A long set (from about 26 songs on A4 portrait with
  tempos and the QR code) takes a second page; the owner accepts this rather than
  a font below 12 pt, which is hard to read from a distance on stage.
- 2026-12-07: Owner decision (#1650), after seeing the result of #1648: the set
  list is **landscape by default** again; the single column in every orientation
  stays. Landscape gives the rows the most width for title and sequence; fewer
  rows fit on a page than in portrait, so a long set reaches a second page
  earlier. Portrait stays selectable, and a page setup remembered on a device
  stays as chosen. Songs stay portrait by default.
- 2026-11-30: Implemented in #1359: `songsPdf` (`app/lib/ui/pdf/song_pdf.dart`) draws
  the `SongBlock`s of `buildSongBlocks`; the block model, the column logic, the
  chord/lyrics pieces (`line_pieces.dart`) and the diagram data (`diagram_data.dart`)
  are free of Flutter widgets. Details settled on the way: the size is searched in
  half points from 14 down to 9 pt, two columns only when they print larger than one;
  a song too long for one page continues in one column at 11 pt with its title on
  every further page; `withoutRepeatedSections` and `printedSequence` in the
  `chordpro` package (a chorus written out twice is `C` in the derived sequence, not
  `C1, C2`); italic markup prints upright (no italic font is embedded); the strum
  arrows of grids need a second fallback font, Noto Sans Math cut down to arrows
  (`tool/pdf_fallback_fonts.py`). `feature-showcase.cho` is rendered in
  `song_pdf_test.dart` and must print without missing glyphs.
- 2026-11-30: Implemented in #1360: *Attach songs* in the set list PDF (remembered
  on the device, off by default) with its own orientation of the song sheets (the
  paper of the set list) and *With my adjustments*; the song pages are counted first,
  so each set list row names the page its song starts on; the set list and every
  song are bookmarks. Songs with sheet music only are left out.
- 2026-11-30: Owner decision: no sheet music in song and set PDFs (§8); it can be
  downloaded as a file and printed when needed. #1361 closed as not planned (#1370).
- 2026-11-30: Implemented in #1364: the web client's sign-in for a visitor who
  opened a set or song link (`next` parameter) shows *What is setDING?* with a link
  to the website; the sign-in follows the browser's language.
- 2026-11-30: Owner decision after testing 0.25.0-beta.1: song PDFs no longer follow
  the exporting person's song display; every PDF uses the classic section style (no
  background, a bar at the chorus only), so it looks the same whoever exports it
  (§5, #1375).
- 2026-12-02: Owner decision after a grid ran into the next column (#1425): a grid
  section is laid out as the same table as on screen (ADR-0012, #484; held beats
  narrow), measured with the advance widths of the PDF fonts. A grid wider than its
  column is split at bar lines into halves, then quarters (8 bars into 4 + 4), down
  to two bars a row, as long as it would otherwise print below 70 % of its size;
  what is still too wide is scaled down as a whole. A strum row splits with its
  chord row. The ChordPro source is not changed.

## Open points

- None at the moment.
