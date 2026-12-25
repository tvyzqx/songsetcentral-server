# ADR-0051: UI design rules

- **Status:** Accepted
- **Date:** 2026-11-21

## Context

The management screens of the app (overview, sets, songs, people, settings) grew
screen by screen, mostly written by agents. A review (issue #743) found that the
same thing was built in several ways:

- **Section headers** were implemented eight times (settings groups, song list, set
  list, set archive dialogs, song display settings, band and organization screens,
  invitations), with top paddings of 16, 20 and 24, regular or bold, and only some
  marked as headings for screen readers; the invitations header was not even in the
  primary colour.
- **Destructive confirmations:** `confirm()` showed a neutral filled button, while
  deleting a band and closing an organization showed an error-coloured one. The same
  helper also asked non-destructive questions (installing an update, signing out).
- **Messages:** about twenty places built their own `SnackBar`; some replaced the
  message shown, others queued behind it; some messages with an action stayed until
  tapped, others went away by themselves.
- **Status colours** were hard-coded Material colours (`Colors.green.shade600` for
  "available offline", `Colors.amber` for ChordPro problems) outside the colour
  scheme, so they ignored the theme.

Without written rules every new screen picks again, and review cannot point to
anything.

ADR-0050 (accepted, #766) already settled the layout of the **settings screen**:
titled sections with dividers, a leading icon on every option, the scope note as a
banner, enforced by `settings_layout_test.dart`. It covers one screen; the problems
above span all of them.

## Decision

1. The **UI design rules** in [`docs/development/ui-design.md`](../../development/ui-design.md)
   are binding for every management screen, dialog and panel: principles, colours,
   layout and spacing, section headers, actions, dialogs, messages, states, panels,
   texts and accessibility, and a checklist for a new screen. Live mode and the song
   renderer keep their own theme and palettes (ADR-0007, ADR-0033).
2. **Shared widgets** carry the rules, and screens use them instead of own versions:
   - `SectionHeader` (`widgets/section_header.dart`) for every section heading;
   - `confirm(destructive: …)` and `destructiveButtonStyle()` for confirmations;
     destructive is the default and fills the confirming button in the error colours;
   - `showMessage()` / `showMessageOn()` / `showMessageWithAction()` / `showUndo()`
     for every message: a new message replaces the one shown unless queued, and a
     message with an action goes away by itself;
   - `StatusColors` (a `ThemeExtension` in `theme.dart`) for success and warning,
     tuned for light and dark.
3. `app/test/ui_rules_test.dart` enforces the rules that can be found in the source
   (no own `SnackBar`, no named Material colours outside the renderer and stage theme,
   no own section header style, no own destructive button style). It runs in
   `make check`.
4. **Relation to ADR-0050:** this ADR is the app-wide base, ADR-0050 the stricter
   rules of the settings screen on top of it. `SettingsSection` builds its heading
   with `SectionHeader`, so settings sections look like every other section; the
   rest of ADR-0050 stays as decided.
5. AGENTS.md points to the rules; a change of a rule changes the document, this ADR's
   decision log and, where possible, the test.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| Extend ADR-0050 to the whole app | One ADR for UI layout | Changes the scope and title of an accepted, settings-specific ADR; its settings-only rules (icon on every option, scope banner) do not fit other screens |
| Only a document, no shared widgets | Nothing to refactor | Every screen re-implements, rules drift again |
| Only shared widgets, no document | Code is the truth | Principles (undo vs. ask, when a panel, when a sheet) are not in any widget |
| Component themes in `ThemeData` (e.g. a destructive `FilledButtonTheme`) | Central | A theme cannot know which button is destructive; headers are not a Material component |
| A custom lint package | Errors in the IDE | A whole analyzer plugin for four patterns; the source test is enough for now |
| **Document + shared widgets + source test** (chosen) | Rules readable, applied by default, the checkable ones enforced | Some rules are checked in review only |

## Consequences

- New screens are faster to build and look like the others; review can point to a
  rule.
- Section headers are now bold everywhere (also the settings sections of ADR-0050), the invitations header turned primary,
  repertoire section titles use the header style, destructive confirmations are red,
  the "after live" hint goes away by itself after 8 s like the other hints.
- A deliberate exception needs a change of the document (and the test's allow list),
  not a local override.

## Decision log

- 2026-11-21: Proposed with the first set of rules and shared widgets (#743); numbered 0051 after ADR-0050 (settings screen layout) was accepted meanwhile, and related to it as the app-wide base.
- 2026-11-21: The owner decided to keep this ADR separate from ADR-0050 (app-wide base, settings rules on top) instead of extending ADR-0050 (#746).
- 2026-11-22: Danger zones (deleting the account, deleting a band, closing an organization) use the shared `DangerZone` tile, tinted with `errorContainer` and outlined in the error colour; `SectionHeader` takes an optional colour for its header (#828, owner's wish).
- 2026-11-22: The song list and the song picker of a set are one list (#884, #886, owner's wish): both are built from the shared parts in `ui/songs/song_list.dart` (search, filters, sections, columns, tile), a change to the list or its filters reaches both, and `song_list_parity_test.dart` fails when they differ.
- 2026-11-21: Accepted by the owner (#746).
- 2026-11-21: Open point resolved (#770): the band, organization, bands, trash,
  deleted bands, closed organizations and MIDI test pages limit their width with
  the new shared `PageWidth`, which also replaces the own width limits of the
  settings, repertoire, library usage, start, sign-in and join screens; the
  checkable rule "no literal page width outside `PageWidth`" is in
  `ui_rules_test.dart`. The MIDI test's mode picker became wrapping chips, so no
  mode hides behind a sideways scroll in the narrower column.
- 2026-11-21: Last open point resolved (#772): `ui_rules_test.dart` also checks that
  every `IconButton` has a tooltip (or a `// No tooltip:` comment saying why) and
  that literal paddings, gaps and `spacing` are 0, 2 or a multiple of 4 (the song
  renderer and the set list PDF exempt). The 23 places that used 3, 6, 10 or 18 moved
  onto the scale; icon-to-text gaps are 8.

- 2026-11-21: The settings are an exception to the width limit (#774): their content uses the width of its pane, in two columns of sections from 1040 (ADR-0050).
- 2026-11-22: Every action in a `PopupMenuButton` menu shows an icon through the
  new shared `MenuAction` (#835); menus that choose a value keep the check. The
  checkable rule "no `PopupMenuItem` with a plain text label" is in
  `ui_rules_test.dart`.
- 2026-11-22: Menu actions that delete or remove something are drawn in the error
  colour (`MenuAction(destructive: true)`, #839); `ui_rules_test.dart` checks it for
  actions with a delete or remove icon.
- 2026-11-22: App bar actions on narrow screens (#838): the shared
  `AppBarActions` moves the icon buttons that do not fit next to the title to the
  top of the overflow menu, above a divider, as `MenuAction`s that keep their
  badge (`MenuAction` takes `active` and `count`); the song screen uses it.
- 2026-11-23: A destructive menu action is the last entry of its menu, set apart by a
  `PopupMenuDivider` (#1031); all menus follow it and `ui_rules_test.dart` checks it.
- 2026-12-04: Leaving a band or an organization is in the danger zone too, next to
  deleting or closing it (#1465): the band and organization screens end with one
  `DangerZone` that holds both actions.
- 2026-12-04: A search field above a list shares the list's left edge (#1468): the song search runs the full width, so search, filters and list start at the same x on wide screens.
- 2026-12-05: Long management screens (#1568, owner feedback on the organization screen): sections are set apart by a divider and say how many entries they have, the action of a section sits in its header (`SectionAction`) instead of in a row that looks like an entry, and people are listed in two columns where the width allows it (`TileColumns`), ordered by role with the role as a tag. Applied to the organization and band screens; open invite links are a collapsible entry below the people. A help button is always the last widget of a section header, at the far right, after the actions (owner).
- 2026-12-06: Whom an option applies to (#1581, owner's wish: with options spread over song, set and live mode it was hard to tell what is personal, for the band or for the organization): one icon and one sentence per scope (personal, set, band, song/organization) in `widgets/scope_info.dart`; a `SidePanel` says its scope in a line below the title instead of behind a (?), `ScopeInfo` shows the scope's icon instead of a generic (?), and `ScopeBadge` marks the one control whose scope differs from its neighbours (the personal live view in a row of a set, the key in live mode where it changes the set). Groups are marked once and only exceptions per control, ⋮ menus stay unmarked, no colour coding.

## Open points

- None.
