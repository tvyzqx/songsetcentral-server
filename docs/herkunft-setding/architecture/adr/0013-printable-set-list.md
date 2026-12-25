# ADR-0013: Printable set list as PDF

- **Status:** Accepted
- **Date:** 2026-11-15

## Context

Bands tape a printed set list to the stage floor or to their amps. setDING can
already export the set list as text (clipboard or `.txt`): a header with set name,
date and venue, then one line per song with title, key for this set (set
transposition, ADR-0006) and sequence (`{x_sequence}`, set-specific or from the song,
ADR-0012). Text is fine for chat messages, but it cannot be printed with a large,
stage-readable layout.

Constraints:

- Offline-first (ADR-0001): the PDF must be created on the device, without a server.
- Flutter client on Android, iOS and Windows (ADR-0002); Linux is used for testing.
- The app already uses `pdfrx` (with PDFium) to display PDF attachments (ADR-0009).
- Characters beyond Latin-1 must print correctly: German umlauts, en dash, ♭ and ♯ in
  keys and sequences, song titles in other languages.
- Open-source licences compatible with the project; no commercial licences.

## Decision

1. **PDF generation in the client with the `pdf` package** (pub.dev, Apache-2.0,
   verified publisher nfet.net, pure Dart PDF producer, all target platforms). No print
   plugin for now.
2. **Embedded font:** a TrueType font is shipped as an app asset and embedded in the
   PDF (candidate: Noto Sans regular and bold, SIL Open Font License), because the
   standard PDF fonts only cover Latin-1/WinAnsi.
3. **Content:** key and sequence for the set as everywhere else in the app (set
   transposition, band arrangement, ADR-0025):
   - Header: set name, date · venue.
   - One row per song: number, title (bold), key for this set, tempo (the band
     arrangement's, otherwise the song's, ADR-0025; the column is left out when no
     song has one), sequence. Long sequences wrap inside their column.
   - Pauses and text items appear as separator rows.
   - Footer: page number when there is more than one page.
4. **Layout:**
   - A4 portrait, black on white, large type for the stage: titles about 18 pt.
   - The font shrinks, down to a minimum of about 12 pt, so that a typical set fits
     on one page.
   - Longer sets continue on further pages.
5. **Output:** "Export …" in the set menu, format "Set list as PDF", saves the file with the existing
   save dialog (`file_picker`). Printing and sharing then happen with the platform's
   PDF viewer; the file is a normal PDF.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **`pdf` package only** (chosen) | Pure Dart, offline, all platforms, small; vector text (sharp, small files); unit-testable output | No native print dialog; fonts must be embedded |
| `printing` package (on top of `pdf`) | Native print dialog, share sheet, `PdfPreview` widget | Native setup per platform (iOS `use_frameworks!`, macOS entitlement); bundles PDFium on Windows/Linux next to the PDFium of `pdfrx` (risk of duplicate/conflicting native libraries) |
| Render a Flutter widget to an image and wrap it in a PDF | Reuses the app's widgets and fonts | Raster output: blurry when printed, large files, page breaks by hand |
| HTML page printed via a browser | Familiar layout tools | Needs a browser/web view, not offline-friendly on tablets, no control over the result |
| Commercial PDF libraries (e.g. Syncfusion) | Rich features | Commercial licence, vendor lock-in |

## Consequences

- One new dependency (`pdf`) and font assets of roughly 1 MB in the app.
- The PDF layout is code (no templates). It can be tested by generating the document
  and checking its text, and by screenshots of the rendered pages via `pdfrx`.
- Printing needs one extra step: open the saved PDF and print it from the platform
  viewer. A native print dialog can be added later with `printing`, if the PDFium
  question is solved.
- The same generator can later be reused for other printouts, e.g. song sheets
  (chords and lyrics) as PDF.

## Decision log

- 2026-11-15: Proposed after the text export of the set list was implemented.
- 2026-11-15: Accepted by the user. Font: Noto Sans regular and bold (SIL OFL 1.1),
  shipped under `app/assets/fonts/` with its licence. Paper size A4 for now; no export
  options yet.
- 2026-11-15: Implemented: "Export set list (PDF for printing)" in the set menu. The
  font size is found by laying out the document from 18 pt down to 12 pt until it fits
  on one page; text and PDF export share one set list model.
- 2026-11-17: The key and sequence for the set include the band arrangement (ADR-0025): song key + band transposition + set transposition; sequence from the set item, the band or the song.

- 2026-11-21: The set list as text (clipboard and `.txt` file) was removed by the
  owner as useless (#714); the PDF is the only set list export. Sets themselves are
  passed on as a set archive (ADR-0043).
- 2026-11-21: After the export, the message offers **Open**, which opens the PDF in
  the default app (ADR-0048, #721).
- 2026-11-22: The PDF is one format of the set's "Export …" dialog, next to the
  set archive (ADR-0043, #870).
- 2026-11-30: ADR-0074 (accepted, #1358) adds song PDFs and an option to attach the
  songs of the set to the set list PDF, reusing this generator and font.
- 2026-11-30: Owner decision (ADR-0074 §4, #1363): the export chooses the paper
  size (A4, A5, Letter; A4 by default) and the orientation; the set list is in
  **landscape by default**. Replaces the fixed A4 portrait of §4 and resolves the
  open points on the paper size and on export options for the page.
- 2026-11-30: Owner decision (ADR-0074 §10, #1363): a setDING footer on every page
  (export date, setDING mark and *Made with setDING · setding.app*, page number
  *n / m*, replacing the page number of §3) and a QR code with the set's share link
  (ADR-0065) bottom right.
- 2026-11-30: Implemented in #1363: paper size and orientation in the export
  dialog (remembered on the device), two columns in landscape, the setDING footer
  and the QR code. The Noto Sans fonts lack ♭ and ♯ (U+266D, U+266F), so these
  characters in titles or sequences do not print (open point).
- 2026-12-07: Owner decision (ADR-0074 §4, #1648): the set list is printed in one
  column in every orientation and in **portrait by default**, replacing the two
  columns in landscape; the title column is as wide as the longest title, the
  sequence gets the rest, and the font shrinks until no row wraps.
- 2026-12-07: Owner decision (ADR-0074 §4, #1650): **landscape by default** again;
  the single column stays.
- 2026-11-30: Fixed in #1366: Noto Music (SIL OFL 1.1) cut down to ♭ ♮ ♯ 𝄪 𝄫,
  with the line metrics of Noto Sans so rows keep their height, is the fallback
  font of every PDF export (`app/assets/fonts/NotoMusic-Accidentals.ttf`, built by
  `tool/pdf_fallback_fonts.py`).
- 2026-12-05: Owner request (#1571): each song row also shows the **tempo** (e.g.
  *120 BPM*), between key and sequence: the band arrangement's tempo, otherwise the
  song's `{tempo}`, as on the song sheet (ADR-0074). A set without any tempo prints
  without the column.

## Open points

- Options in the export: font size (normal/large), with or without sequence and key,
  one page forced? (Paper size and orientation: decided, ADR-0074 §4.)
- Native print dialog via `printing`: check whether it can share the PDFium of
  `pdfrx` on Windows/Linux.
- Font choice: Noto Sans (wide coverage) or the app's UI font for a consistent look.
