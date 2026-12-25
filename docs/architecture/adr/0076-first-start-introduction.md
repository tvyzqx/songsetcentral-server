# ADR-0076: A short introduction on the first start

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

Someone who installs setDING lands on the *Overview* (ADR-0045) with an
example song and no guidance. Nothing tells them:

- that they should choose their **instrument** first: it decides conditional
  ChordPro parts, chord diagrams and drummer mode (ADR-0012, ADR-0026), and
  defaults to guitar;
- where the **sets** are, where a song is **edited**, and how **live mode**
  (ADR-0007) is started;
- how they **join their band**: with an invitation link or QR code from the
  band's leader or an admin (ADR-0017, ADR-0023), which a new user does not
  know to ask for.

The website explains all of this, but few people read it before trying the
app. The owner asked for a small guided introduction (#1444).

Forces:

- setDING runs on stage: nothing may pop up in live mode or block the start
  before a gig (ADR-0007, ADR-0036, ADR-0041).
- The layout differs between phones (navigation bar), tablets and desktops
  (navigation rail) and the web client, which requires signing in and a band
  first (ADR-0018).
- Personal settings, the instrument among them, follow the account to other
  devices (ADR-0027).
- Every screen follows the UI design rules and shared widgets (ADR-0051);
  every text exists in all languages (ADR-0008); a visible feature is shown
  on the website with a screenshot.
- Existing installations already know the app: an update must not show it.

## Decision

The introduction has two parts, both built with Flutter and
`shared_preferences`, without a new dependency.

### 1. Welcome pages on the first start

- A **full-screen page view of five pages**, shown once on a **new
  installation**, over the overview:
  1. **Instrument:** a short welcome and the choice of the instrument (the
     list of `instrumentNames`), stored in the personal settings. Already set
     on this account (ADR-0027, a device added to an existing account): the
     choice is preselected. Only the instrument: the voice or role
     (ADR-0012) and the chord display (ADR-0022, ADR-0055) stay in the
     settings.
  2. **Join a band:** the band's leader or an admin sends an invitation
     link or QR code; opening it, or *Join with invitation* (*Organization &
     bands* → *Join* when signed in), adds the person to the band. Without a
     band, the local library works on its own. Not shown on web, where a band
     is already required (ADR-0018).
  3. **Sets:** what a set is and where the *Sets* tab is.
  4. **Songs and editor:** the song list, the example song, and where a song
     is edited (ChordPro, ADR-0003).
  5. **Live mode:** how a set or song is played on stage, turning pages with
     a page turner or swipes.
- Each page has a picture taken from the screenshot tests of the website
  (`docs/screenshots/`, light and dark), a title and at most two sentences.
- *Skip* on every page, *Next* / *Done*; Esc and Back close it (ADR-0049).
  Skipped or finished, it is not shown again on this device; interrupted
  (the app closed or killed while it is open), it comes again at the next
  start.
- **When:** the app knows a new installation by its empty preferences before
  anything is stored (`recordFirstStart`, ADR-0041); only then does it mark
  the introduction as pending. Updated installations never see it. On web,
  it is shown after the first sign-in on that browser.
- Never in live mode, and not when the app is opened through a deep link
  (ADR-0065: share links, invitations): the introduction waits until the next
  start on the overview.

### 2. First-visit hints

- The first time someone opens **live mode** or the **song editor** on this
  device, a short one-time hint at that place explains its main gestures
  (live mode: tap zones, page turner, back; editor: ChordPro, preview).
- Shown with the shared message widgets (ADR-0051) and closed with one tap;
  in live mode only before the first song is turned, in the stage theme, and
  never during a running set again.
- **Live mode draws its tap zones** while its hint shows (#1662): three
  translucent areas over the stage in their real widths (30 / 40 / 30 %),
  each with an icon and what a tap there does (*Previous page*, *Controls*,
  *Next page*). They take no taps, so the first tap already does what it
  says, and they go with the hint (*OK*, its 12 seconds) or at the first tap
  or turn. *Show introduction* brings them back with the hint.

### 3. Showing it again

- *Show introduction* in the settings (section *Storage & info*, next to
  *What's new*) opens the welcome pages again and resets the first-visit
  hints.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Welcome pages + first-visit hints (chosen)** | Instrument chosen right away; no navigation by the tour; same on every layout; hints appear where they are needed | Pictures instead of the real screen; two small mechanisms |
| Coach-mark tour across screens (dim the screen, highlight a widget, navigate on) | Shows the real controls | Has to navigate between tabs and screens and find widgets in phone, tablet and web layouts; breaks with every layout change; hard to test |
| A package (`showcaseview`, `tutorial_coach_mark`) | Ready-made highlight overlays | Same cross-screen problems; a new dependency to keep at its newest version (ADR-0071); its look outside the design rules |
| Only a link to the website | No code | Not offline; few people follow it; the instrument stays on guitar |
| Nothing | No work | New users miss the instrument and live mode |

## Consequences

- New users choose their instrument before they see their first song, and
  know where sets, the editor and live mode are.
- The welcome pages reuse the website screenshots; a change to those screens
  re-renders their pictures in the same PR (`make screenshots ONLY=…`), so
  the pictures may lag behind until then.
- New texts in all ARB files; widget tests for: shown on a new installation,
  not after an update, not again after *Skip*, instrument stored, hints shown
  once, nothing in a running set; a screenshot test of the welcome pages and
  a website page section (de, en) under *Getting started*.
- Integration and screenshot tests start with a fresh profile: they mark the
  introduction as seen, so they keep starting on the overview.

## Decision log

- 2026-12-04: Proposed (#1444).
- 2026-12-04 (owner answers): the first page asks for the instrument only,
  not the voice or role or the chord display; a page about joining a band
  with an invitation; no page about importing songs (the website explains
  it); no extra page or hint for band admins about organizations and roles.
- 2026-12-04: Accepted by the owner (#1444).
- 2026-12-04: Implemented (#1444): `app/lib/ui/introduction/` (route
  `/introduction`), the pictures bundled in `app/assets/introduction/` (about
  800 KB) and refreshed by `tool/copy-screenshots.sh`, a test that they match
  `docs/screenshots/`; the first-visit hints are messages with *OK* that stay
  12 seconds; *Show introduction* under *Settings › Storage & info*, section
  *Help & info*.
- 2026-12-04: The pictures follow the layout of the device (#1453): below
  the navigation-rail width (`navigationRailWidth`, phones and narrow
  windows) the set, editor and live pages show phone screenshots
  (`<name>_phone`, 420×900, rendered by the tour screenshot test), wider
  screens the tablet ones; `join_scan` stays a phone picture on every device.
  Chosen by width, not by platform, because the layout follows the width.
- 2026-12-04: The join page follows the layout too (#1455): wide screens
  show `join_scan_tablet` (1280×800, rendered by the join screenshot test),
  narrow ones `join_scan`; `introductionPictures` maps each page to its
  (wide, phone) screenshot.
- 2026-12-04: The pending flag is removed when the welcome pages are closed
  on purpose (*Done*, *Skip*, Esc, Back), no longer when they open (#1457):
  an introduction interrupted by closing the app comes again.
- 2026-12-08: Owner request (#1662): the first-visit hint of live mode draws
  the three tap zones over the stage while it shows; they take no taps and go
  with the hint or at the first tap or turn.

## Open points

-
