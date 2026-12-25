# ADR-0007: Live mode, no leader sync

- **Status:** Accepted (leader sync rejected)
- **Date:** 2026-11-14

## Context

During a performance the hands are on the instrument. Page turning must be possible
via a minimal gesture (tap, swipe) or a foot pedal. The screen must not turn off and the display
must not change unexpectedly.

A feature found in some apps is a "leader sync": when the band leader picks the next
song, all tablets follow automatically. We evaluated whether this is needed.

## Decision

### Live mode (MVP)

- Full screen, **wakelock** active, status bar hidden.
- **Screen stays on:** a `StageWakeLock` (`app/lib/platform/stage_wake_lock.dart`, on top of `wakelock_plus`) keeps
  the screen on while a live view is open. It counts the open live views and turns the screen's wake lock off only
  when none is left, applying each change in order, so leaving live mode and opening it again right away never lets
  the screen turn off. When the app returns to the foreground the wake lock is set again, since not every platform
  keeps it in the background. If the platform does not keep the screen on (it throws, or reports it off afterwards,
  e.g. Linux without a desktop portal or a browser without the Screen Wake Lock API), a message says so once
  when live mode starts ("The screen may turn off – check the device's power settings"), while playing only an
  icon stays in the bottom bar, its explanation on a tap (#1469), and the log records it. The app cannot stop the
  power button, an empty battery or the user leaving the app; on stage the tablet belongs on the charger, and
  leaving the app by accident is up to the operating system (iOS Guided Access, Android screen pinning).
- **Time of day and playing time (#1505):** full screen hides the system clock, so the info line below the stage can
  show the **time of day** and the **playing time**, at its very end like a status bar. Two separate device settings
  (`liveClock`, `liveElapsed`; ADR-0027), both off by default: nothing new on stage unless asked for. The time is
  written as the system writes it, in 24 hours or in 12 hours (`liveClockFormat`), **without seconds**: nothing ticks
  in the corner of the eye. The playing time counts whole minutes since live mode opened ("37 min"); a tap on it
  starts it again at zero, with an undo, since live mode is often opened before the gig begins and a tap on stage can
  be an accident. It is kept only while live mode is open. In drummer mode on a small screen in landscape, where the
  info line only appears for its notices (ADR-0026), neither is shown.
- **Battery level (#1515):** full screen hides the battery of the system too. A third device setting (`liveBattery`,
  off by default, ADR-0027) shows it in the info line between the playing time and the time of day: an icon and the
  percentage, read when live mode opens, then every minute and at once when the device is put on or taken off the
  charger. At or below **20 %** and not on the charger it turns to the error colour; no message while playing (quiet
  by default, ADR-0051). A device without a battery, or one that does not tell (a desktop PC, a browser without the
  Battery Status API), shows nothing. Read with **`battery_plus`** (owner decision) behind `BatteryPlatform`
  (`app/lib/platform/device_battery.dart`), like the wake lock. Until `battery_plus` allows `upower ^0.8.0`, the app's
  `pubspec.yaml` overrides `upower` to 0.8.0 (its newest release, used on Linux only): `battery_plus` 7.1.2 asks for
  `upower ^0.7.0`, whose `dbus ^0.7.0` clashes with the `dbus ^0.8.0` of `wakelock_plus`. Not shown where the time of
  day is not (drummer mode on a small screen in landscape).
- **Input:**
  - Tap on the left/right part of the screen (the outer 30 % each; the middle 40 % shows the controls), swipe. The
    first time live mode opens on a device, the zones are drawn over the stage with the first-visit hint (ADR-0076,
    #1662).
  - **Bluetooth page turners** (foot pedals registering as HID keyboards) and keyboards: **right arrow, down arrow,
    Page Down and Space** turn forward, **left arrow, up arrow and Page Up** back, exactly like the right/left tap zones
    (the scroll position, the pages of a song and PDF pages/spreads first, then the next/previous song). Down/up arrow
    cover page turners switched to an up/down mode; in a song that scrolls (it does not fit, or fitting is off) they
    scroll it first by the same step as the tap zones, not line by line. The mapping is fixed (not configurable).
    One press turns once: a held key (key repeat) does not turn again, so it never races through the set. The keys are
    taken before the focused widget (an early key handler of the focus manager), so they work whichever widget of live
    mode has the focus, and Space never presses a focused button; while a dialog, sheet or menu opened from live mode
    is on top, and in text fields, the keys stay theirs. Escape leaves live mode (see *Leaving live mode*).
    On Android the Flutter view keeps the focus in touch mode (`MainActivity`): otherwise Android consumes the
    first navigation key after a touch to assign the focus and draws its focus frame around the whole screen, so
    the first press of a page turner would not turn (issue #663).
  - **Beat (ADR-0026):** while the current song can have a beat, a forward key held for at least 0.6 s starts or
    stops it and does not turn; a shorter press turns when the key is released (otherwise forward keys turn on
    key down as before). Enter (also on the number pad) starts and stops the beat; Space as well instead of
    turning when the device setting *Space starts the beat* is on (#969).
- **Leaving live mode (#1657):** easy on purpose, hard by accident, and cheap to undo.
  - The tap in the middle that shows the control bar also shows a slim **bar at the top** with the back arrow at the
    top left (*Exit live mode*), where every app has its way back, and the title of the item on stage; the position
    in the set stays in the info bar. The control bar has no way out of its own any more. Like the control bar, the
    top bar overlays the page (it covers the song header and, in drummer mode, the panel's switch until the controls
    are closed), so showing it never fits the song again.
  - The back arrow and **Escape** leave at once: both are pressed on purpose.
  - A **back of the system** does not leave at once: the Android back gesture or button, iOS swipe-back and the
    browser's back button. On stage a swipe that turns back can start at the screen edge and become a system back,
    and leaving ends the projection, the beat, MIDI and the playing time. The first one only says *Go back again to
    leave live mode*; a second one within 3 s leaves. Live mode has a `PopScope` for the back of the system and the
    live routes an `onExit` guard for the browser's back button, which does not ask the `PopScope` (ADR-0065).
  - **While the lyrics are projected**, every way out asks first (*Leave live mode?*): leaving ends what the
    audience sees (ADR-0051: ask before something that affects others).
  - **Resume:** after leaving the live mode of a set, a message says where it stood (*Live mode left at <title>*)
    and offers **Resume**, which opens it again with the items as they were on stage (a key for now and keys changed
    on stage included), at the same item and page of the song, the playing time going on (ADR-0051: undo rather than
    ask). It is offered while the message shows; the position is not stored. A single song offers no resume: its
    screen opens it again in one tap.
  - **End of the set:** a forward turn at the last page of the last item says *End of the set* (*End of the song* for
    a single song) with **Exit**, instead of doing nothing; a message that goes away by itself, nothing covers the page.
- **The controls close on a turn (#1660):** the control bar and the bar at the top stay open until the next tap in
  the middle, or until a turn: a tap on the left or right third, a swipe, a page turner or keyboard key, a jump to
  another item (set overview, set list of the wide song map). Whoever turns is playing again, and the bars cover
  the page and block jumping on the progress bar. What does not turn leaves them open: a long press of a forward key
  that starts or stops the beat, and the menus and dialogs opened from the bar, whose keys stay theirs. No timer
  closes them: a bar that disappears while someone is still choosing would be a surprise on stage.
- **Page turn modes:** full page, half page (top half already shows the next page), optional auto-scroll based on tempo/duration.
- **Layout – fit to screen (default, configurable in the settings):** the whole song fits on the screen without scrolling.
  Sections are kept whole and arranged automatically in reading order into 1–4 columns; the arrangement with the largest
  font wins (more columns only when clearly better). A repeated chorus (`{chorus}`) is shown as a short label only when
  needed to fit. A long song is split into **pages** (up to 4) when that gives a clearly larger font than one page;
  pages continue the columns in reading order, each page filled as far as it goes. A font above the base font size is
  no reason for another page, and `{column_break}`/`{new_page}` in the song keep it on one page. Tapping right/left
  (or swiping left/right) turns the pages of the song before turning to the next/previous song; the bottom bar shows the page (e.g. "Page 1/2").
  The *half page* setting does not apply to song pages. Scrolling is used only if the song does not fit even on pages
  (a single section taller than the page at the minimum font size), or when fitting is switched off.
- **Progress bar of the set:** a thin bar across the whole width between the page and the bottom bar shows where the
  set stands and whether more of the current song follows, seen from the corner of the eye instead of read in the
  bottom bar. Each item of the set is a segment, separated by a clear gap; played items are muted, upcoming ones
  neutral. Only the current song is split into its pages (song pages, PDF pages, landscape spreads) with thin gaps:
  the current page in the accent colour, the pages still to come in a light accent tone, previous pages muted. A song
  that scrolls fills its segment continuously up to the bottom of the screen. Pauses and texts are a dashed line,
  never filled; the current one is dashed in the accent colour. The current segment is wider, so its pages stay
  apart in long sets. The pages of the other songs are not shown: they are known only once a song is fitted or its
  PDF opened, and fitting every song up front would slow down opening live mode. The bar sits below the page, so it
  never covers text. On by default, can be switched off in the live settings ("Progress bar of the set").
- **Jumping on the progress bar (hold and drag):** a tap on the bar does nothing: it is thin, right below the page-turn
  zones, and a jump by mistake on stage is worse than none. A **long press** on the bar (held 250 ms, shorter than the
  usual 500 ms long press, which felt slow on stage; the touch zone reaches 24 px up into the page, where it takes only
  the long press, so taps and swipes still turn the page) starts scrubbing: the
  bar grows over the bottom of the page, the item under the finger is outlined and a label above it names the item
  (title and key, as in the footer preview), with a light haptic tick on each new item. Dragging changes the item,
  releasing jumps to it like the set overview. Releasing on the current item or far above the bar cancels. Not while
  the control bar or the drawing tools cover the bottom of the page, and not when the bar is switched off (the set
  overview stays the way to jump there); pedals and keys are unchanged (#979).
- **Chords or Nashville on stage:** a toggle in the middle of the control bar switches the current song between chord
  names and Nashville numbers (personal per-song Nashville overlay, ADR-0006); it is disabled when the song has no key.
  On narrow screens it gets a row of its own above the other controls.
- **Font size on stage:** the Font menu of the control bar (tap in the middle of the screen) makes the text smaller or larger (personal
  font scale, ADR-0006); larger text is split into as many pages as needed instead of scrolling, with fewer columns
  when chord lines would not fit. *Fit to page* in the same menu fits the song again: with fitting on, it resets the scale to 100 %,
  i.e. the fitted size; with fitting off, it sets the scale at which the song fits the page with the configured columns
  and chorus display (between 50 % and 250 %).
- **Song screen (outside live mode):** the song is fitted to the visible area in the same way (fit to screen setting,
  columns and repeated chorus as in live mode, personal font scale on top, no pages). When it does not fit, or with
  fitting switched off, it keeps the base font size and is split into the fewest columns with which it fits; if none
  does, into as many columns as the width allows (each at least 220 px and wide enough for the chord lines) and it
  scrolls.
- **Settings:** fit to screen on/off, maximum number of columns (automatic = up to 4, or 1/2/3), repeated chorus
  (automatic / always in full / always as label), base font size, appearance on stage, progress bar of the set,
  beat and click (ADR-0026).
- **Beat, count-in and click (ADR-0026):** the tempo chip of the header starts and stops the beat of the song (the
  tempo as played tonight, changeable in the control bar until live mode is left); dots beside the time signature
  follow the beat, the count-in shows large numbers over the page, for drums the edge of the screen flashes; the
  click plays on the device's audio output. Another item of the set stops the beat; with the automatic start the
  next song counts in.
  For drums, a song map (the parts as played with cues and drum notes) can replace the chord sheet, and the footer
  adds the next song's tempo and time signature. On wide screens a panel beside the song map shows the beat large
  and the set with tempo and time signature; a tap on a song turns to it.
- **Appearance on stage:** a per-device setting independent of the app theme: *as app* (default), *dark* (also when
  the app is light) or *black* (true black page, very dark bars, e.g. for OLED screens). The live view, its control
  bar, the bottom bar, the set overview and the PDF background follow it. Chords are drawn in a stronger colour than
  elsewhere in the app, with a contrast of at least 7:1 in every variant: deep brand blue on light, amber on dark and black.
- **Parts outside the sequence:** in live mode, a song with a sequence (set item, band arrangement or the song's own
  `{x_sequence}`, ADR-0006/ADR-0025; a single song: the arrangement of the band chosen on the sets tab or its own) shows the sections whose part appears in it (`V` matches every
  verse, `V2` only the second) normally and the other parts **dimmed** (reduced opacity, same layout). The personal
  setting **Show parts outside the sequence** (`showOutsideSequence`, default on, synced with the person) hides them
  instead: then only the parts of the sequence are shown and the header says which parts are hidden
  ("Hidden (not in the sequence): V3, B"). Either way the song stays in document order; order and repetitions of the
  sequence are not applied. Sections that are no part (unlabelled, tab, grid) are never dimmed or hidden. If the
  sequence matches none of the song's parts, the song is shown whole.
- **Key and tempo at a glance:** the live header shows the key as played (band arrangement, set item transposition
  and capo, ADR-0025), the tempo and the time signature as large chips beside the title (below it on narrow
  screens); the song is fitted to the space below the header. The song screen keeps the compact info line.
- PDF attachments (ADR-0009) are shown in live mode with the same page-turn input.
- **Next song prepared ahead:** the direct neighbours of the current item (previous and next) are built and fitted
  before the turn, PDFs opened (landscape spreads also rendered), so turning never shows an empty or half-laid-out
  page. They are prepared in idle time after a turn, never in the frames of a turn animation, where a long frame
  would be a visible stutter: the fit runs between frames, the song is built a few lines per frame (all its pages,
  so turning a page of the song only shows another one), and the page left behind is kept until the turn is over
  and then taken down the same way. A turn to a page that is not fully
  prepared yet (turning faster than the preparation, a jump from the set overview) builds it at once. Items further
  away are not kept, so memory stays bounded in long sets.
- At the end of a song → next item in the set; footer preview "Next: *Title* (key)".
- Quick jump to any song of the set (set overview), e.g. when the set order changes spontaneously on stage.
- **Sync freeze:** Incoming changes are not applied in live mode: the sync is paused. After leaving live mode, one hint sums up what others changed meanwhile (#691).

### No leader sync

**Every member navigates independently.** There is no synchronized navigation
between devices – neither over the local network nor via the backend.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Independent navigation** (chosen) | Simple, no network on stage required, no single point of failure | Spontaneous set changes must be announced verbally |
| Leader sync via LAN/WebSocket | Works without internet, low latency | Same Wi-Fi for all devices required, considerable effort (discovery, permissions, multi-device testing) |
| Leader sync via backend (realtime) | Infrastructure exists | Requires internet → violates ADR-0001 |

## Consequences

- No local network communication between devices → no iOS "Local Network" permission or firewall issues.
- Navigation in live mode still goes through a central `LiveController` (local input only), which keeps the live logic testable and leaves room for a later extension.

## Decision log

- 2026-11-14: Leader sync is not needed and is removed from the roadmap. Each member turns pages on their own device.
- 2026-11-14: In live mode the song is fitted to the screen without scrolling; sections are arranged in columns automatically. Fitting, maximum columns and the display of repeated choruses are configurable in the settings.
- 2026-11-15: Sync is paused while live mode is open; a sync requested meanwhile runs after leaving live mode (issue #17, ADR-0004).
- 2026-11-16: Foot pedal / keyboard page turning removed, not needed for now; may be implemented again later (issue #149). Tap and swipe remain.
- 2026-11-16: Fit-to-page button in the live control bar next to the font size buttons; resets the personal font scale to the fitted size (issue #173).
- 2026-11-16: Fit to page also works with fitting switched off: it measures the font scale that fits the page (issue #175).
- 2026-11-16: Long songs are split into pages instead of shrinking far or scrolling: pages only for a clearly larger font, enlarged text (personal scale above 100 %) is paged too, half-page turning does not apply to song pages (issue #177).
- 2026-11-16: Swiping turns pages exactly like tapping: the scroll position, the pages of a song and PDF spreads/pages first, then the next/previous song (issue #181).
- 2026-11-16: The song screen fits the song to the visible area like live mode; a song that does not fit is split into columns and scrolls (issue #183).
- 2026-11-16: Chords/Nashville toggle in the middle of the live control bar, stored as the personal per-song Nashville overlay (issue #184).
- 2026-11-17: In the live mode of a set, only the parts of the song sequence are shown; the header names the hidden parts (issue #257).
- 2026-11-17: The previous and next item are built and fitted ahead (PDFs opened, landscape spreads rendered), only the direct neighbours are kept (issue #262).
- 2026-11-17: Key, capo, tempo and time signature are shown as large chips in the live header instead of a small info line (issue #264).
- 2026-11-17: Appearance on stage (as app / dark / black) independent of the app theme, with stronger chord colours in live mode (issue #263).
- 2026-11-17: Page turning with Bluetooth page turners and the keyboard is back, reversing the removal of 2026-11-16 (#149/#152): right arrow, Page Down and Space forward, left arrow and Page Up back, like the tap zones; fixed mapping; key repeat is ignored (one press turns once). Resolves the open point "Foot pedal support again later?" (issue #261).
- 2026-11-17: The light stage chord colour follows the brand palette: deep brand red `#852309` instead of indigo (issue #269).
- 2026-11-17: Down arrow also turns forward and up arrow back, for page turners switched to an up/down mode, with the same behaviour as the other keys (scroll position first, key repeat ignored, text fields of dialogs keep them). Answers the key mapping part of the open point on page turners: a fixed mapping covering both modes instead of a configurable one (issue #286).
- 2026-11-17: The stage follows the accent colour chosen in the settings: on light the chords use a deep tone of the accent (brand red `#852309` by default), the dark and black stage use the accent's dark scheme; chords on dark and black stay amber for every accent (issue #300).
- 2026-11-17: The screen stays on reliably: the wake lock counts the open live views and applies changes in order, is set again when the app returns to the foreground, and a wake lock that does not hold is shown in the bottom bar (issue #294).
- 2026-11-17: A folded corner at the bottom right shows that more of the song follows (song pages, scrolling, PDF pages and spreads), a final barline marks its last page; can be switched off in the live settings (issue #305).
- 2026-11-17: The folded corner and the final barline are replaced by a progress bar of the set above the bottom bar: thick gaps between the items, thin gaps between the pages of the current song, current page in the accent colour, pauses and texts dashed; the folded corner was too large (issue #311).
- 2026-11-17: The neighbours are prepared in idle time after a turn instead of in the first frames of the turn animation: the fit runs between frames, the song is built a few lines per frame, the page left behind is taken down after the turn in the same way; a turn to a page that is not prepared yet builds it at once. All pages of a song are built, so turning a page of the song only shows another one; rebuilding the live screen (e.g. when the page changes) no longer builds the songs again (issue #296).
- 2026-11-17: The brand colour became the night blue of the setDING logo (#319): on a light stage the chords are deep brand blue `#2A3D9C` (about 9:1); the former brand red `#852309` belongs to the new accent "Red", which replaces "Blue". Amber on dark and black is unchanged and matches the brass of the logo.
- 2026-11-17: Drummer mode accepted (ADR-0026, #325): beat display in the header, count-in overlay, click on the in-ear, song map for drums; a long press (≥ 0.6 s) of the forward key starts/stops the click without turning (one press still turns once), Enter joins the fixed mapping as start/stop of the click. Details in ADR-0026; this ADR is updated when it is implemented.
- 2026-11-17: Beat display, count-in overlay, edge flash and tempo on stage of the drummer mode (ADR-0026, #333).
- 2026-11-17: Long press (≥ 0.6 s) of a forward key and Enter start and stop the beat (ADR-0026, #335); with a beat, a short forward press turns on key up.
- 2026-11-17: Song map instead of the chord sheet for drums; the footer shows the next song's tempo and time signature for drums (ADR-0026, #336).
- 2026-11-17: Wide song map: beat large and the set (tap to turn) in a panel left of the song map (ADR-0026, #357).
- 2026-11-17: In the wide song map the tap zones are thirds of the whole screen, empty areas of the panel included (ADR-0026, #363).
- 2026-11-18: MIDI program changes per song in live mode decided in ADR-0039 (accepted, #510): when a song becomes current, its personal keyboard program is sent over USB; page turning by MIDI stays open.
- 2026-11-19: Owner request (#550): the parts outside the sequence are shown dimmed by default instead of hidden, in document order; the new personal setting **Show parts outside the sequence** (`showOutsideSequence`) switched off restores hiding them. Dimming changes only the painting, not the layout; with the parts shown, the annotation layout fingerprint uses the whole song (no sequence).
- 2026-11-19: Owner request (#552): a single song played live (from the song screen) applies its sequence too: the arrangement of the band chosen on the sets tab, otherwise the song's own `{x_sequence}`; parts outside are dimmed or hidden and the header names hidden parts and the source of the sequence, as in a set.
- 2026-11-20: Android: the Flutter view keeps the focus in touch mode and the system focus highlight is off, so the first page turner press after a touch turns instead of only showing a green frame around the screen (issue #663).
- 2026-11-20: Owner request (#691, decided with the end-to-end tests of #692): the "discreet notice" of incoming changes is not shown during live mode. Nothing is known about them while the sync is paused, and nothing on stage should change. The sync that catches up after live mode ends with **one** SnackBar that sums up what others changed during the performance ("1 song deleted, 2 songs changed"), with *Show* opening *Recent changes* (ADR-0045).
- 2026-11-23: Space can leave the fixed mapping (#969, ADR-0026): with the device setting *Space starts the beat* on, Space starts and stops the beat like Enter instead of turning forward.
- 2026-11-23: The progress bar of the set takes a long press: holding and dragging along it names the item under the finger, releasing jumps there; a tap still does nothing (owner request, #979).
- 2026-12-02: The control bar gets a capo button next to the key picker (owner request, #1399): it changes the **personal** capo of the song (layer 3, ADR-0006; capo stays personal, ADR-0025) with the same choices as the personal panel (as in the song, no capo, frets 1–9, each with the key of the shapes); the badge shows the current fret. Shown wherever the key picker is; on narrow bars it moves into the row above with the chord view toggle. In rehearsal a new key for the singer often means a new capo, without leaving live mode.
- 2026-12-02: Scrubbing on the progress bar starts after a 250 ms hold instead of the default 500 ms long press, and moving the finger repaints only the scrub overlay (owner feedback on a tablet, #1403).
- 2026-12-04: On screens at least 1100 wide every control of the control bar has a short label below it and the chord view toggle names the views (Chords / Nashville / Numerals), but only where the labelled bar fits its width (measured, so long labels in some languages fall back to the symbols); phones keep the symbols, so the bar takes no more of the song (#1463). A label's tap does what its button does; the button's tooltip stays its accessible name.
- 2026-12-04: A failed wake lock is said once, as a message when live mode starts, where the band can still fix the device's power settings; while playing only an icon stays in the info bar instead of a red line of text, and a tap on it repeats the message (#1469, quiet by default, ADR-0051).
- 2026-12-04: The control bar keeps the stage tools in sight and puts the rest in menus: Smaller, Larger and Fit to page are one **Font** menu (Smaller and Larger keep it open, for several steps; #1491), and Project lyrics and Report a mistake are in a **More** menu (⋮) at the end of the bar, with a dot on ⋮ while projecting (#1487, #1489).
- 2026-12-05: Owner request (#1505): the info line can show the time of day (as the system, 24 hours or 12 hours, no seconds) and the playing time in minutes since live mode opened (a tap restarts it, with an undo); two separate device settings, both off by default.
- 2026-12-05: Owner request (#1515): the info line can show the battery level, in the error colour at or below 20 % off the charger; a device setting, off by default. Read with `battery_plus` (owner decision); the owner accepted a `dependency_overrides` entry for `upower ^0.8.0` until `battery_plus` allows it.
- 2026-12-05: The open point of #1515 is decided (#1522, ADR-0045): the overview's *Ready to play* warns about a battery at or below 25 % off the charger.

- 2026-12-08: Owner request (#1657): leaving live mode moves to a bar at the top (back arrow at the top left,
  title), shown with the control bar, whose ✕ goes; a back of the system leaves only when repeated within 3 s,
  every way out asks while the lyrics are projected, *Resume* after leaving a set continues at the same item, page
  and playing time, and a turn past the end of the set says so with *Exit*.
- 2026-12-08: Owner request (#1660): every turn (tap zone, swipe, page turner or key, jump to another item) closes
  the control bar and the bar at the top; a long press that starts the beat does not. No timer closes them.
- 2026-12-08: The tap zones (30 / 40 / 30 %) are drawn over the stage with the first-visit hint of live mode
  (#1662, ADR-0076); their widths stay as they are.
- 2026-12-10: Space for notes below the sequence of the header (ADR-0082, #1715): fit to page and the page split count in a personal gap of 0, 2 or 4 line heights; with a gap, leftover space of a page goes into it and the song stands at the bottom.
- 2026-12-10: Owner decision (#1732): the set overview of live mode lets the items of a set be **moved** by a drag handle, for orders changed during a rehearsal, modelled on the key (ADR-0025, #1602). Those who may edit the set (ADR-0023) move the **set itself**: stored like a move in the set editor and synced after live mode. Everyone else gets an **order for now**: on the device only, never stored or synced, gone when live mode is left (kept by *Resume*, #1657, like a key for now); the overview says so with the scope icon and sentence, names it *Temporary order* once it differs from the set's and offers *Back to the set's order*. The item on stage stays on stage at its place in the song; its tempo for tonight, a running beat, its keyboard program and its prepared neighbours move with it, and turning follows the new order. Items live mode leaves out (a song deleted meanwhile) keep their places in the set. The **sync freeze stays**: a planner's move reaches the others when they start live mode again; no leader sync.

## Open points

- Remove the `upower` override in `app/pubspec.yaml` once a `battery_plus` release allows `upower ^0.8.0` (#1515).
- Windows: `wakelock_plus` requests only `ES_DISPLAY_REQUIRED`. Check on a real Windows tablet that it does not go to
  sleep during a long song; if it does, additionally request `ES_SYSTEM_REQUIRED` (issue #294).
- Which page turner model (for testing on real hardware)? Configurable key mapping needed for pedals sending other keys?
- MIDI control: program changes sent to a keyboard are decided in ADR-0039; page turning by MIDI from a keyboard or
  pedalboard is still open.
