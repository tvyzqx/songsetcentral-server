# ADR-0025: Band arrangements between song and personal overlay

- **Status:** Accepted
- **Date:** 2026-11-17

## Context

Songs belong to the organization and are shared by all its bands (ADR-0017). Since
ADR-0023, band leaders no longer edit songs of others: the library is maintained by
librarians and organization admins. Bands still need to adapt songs for themselves:

- a choir sings a song in A, the youth band in C;
- one band plays verse–chorus–verse–chorus, another adds a bridge and an outro;
- the youth band plays the song faster than the choir.

Today this is only possible in two places, and neither fits:

- **Set items** (layer 2, ADR-0006) hold a transposition and a sequence, but only for
  one set. The leader repeats them in every set, and a song opened on its own shows
  none of it.
- **Personal overlays** (layer 3, ADR-0006, ADR-0020) are private per person. Every
  band member would have to set the band's key themself.

ADR-0023 decided that band leaders and set planners maintain a **band arrangement**
and left its design to this ADR.

## Decision

### Layers

A new layer between the song and the set item (ADR-0006, applied in this order):

1. **Song** (ChordPro, organization): original key, sequence, everything else.
2. **Band arrangement** *(new)*, per band and song: the band's key, sequence and tempo.
3. **Set item**, per set: "tonight" on top of the band's key, or another sequence.
4. **Personal overlay**, per person and song: transposition/capo, notes, font size, …
5. **Device settings**.

The arrangement **never changes the song**. A correction of the song by the library
(ADR-0023) reaches every band, with their own arrangements still applied.

### Contents of an arrangement

| Field | Meaning | Default |
|---|---|---|
| `transpose` | Semitones relative to the song's key (the band's key) | 0 |
| `sequence` | Song sequence in `{x_sequence}` syntax (ADR-0012) | null = as in the song |
| `tempo` | Tempo in BPM for this band | null = as in the song (`{tempo}`) |

The key is stored as a transposition relative to the song (like set items), so it
stays correct when the library fixes the song but not its key. The app shows it as
the resulting key ("C (+3)").

Capo, font size and Nashville stay **personal** (layer 4): they depend on the
instrument and the person, not the band. There are **no band notes**: they are not
needed for now (owner); personal notes stay as they are.

### How it combines

- **Transposition:** song + arrangement + set item; the personal transposition
  applies only outside a set (#1406, see the decision log), the personal capo always. A set item's
  transposition becomes relative to the band's key: "−2 tonight" means two semitones
  below the band's key. Existing set items keep their value: without arrangements
  the band's key is the song's key, so nothing changes for existing sets.
- **Sequence:** the first that is set wins: set item, arrangement, song.
- **Tempo:** the arrangement's tempo replaces the song's `{tempo}` wherever the app
  shows or uses it (song header, set list, a later metronome or count-in, ADR-0007
  roadmap); the song keeps its own value.
- **Where it applies:**
  - in a set and in live mode started from a set: the arrangement of the set's band;
  - on the songs tab and when a single song is played live: the song is shown
    **as written**, except that a single song played live follows the sequence
    of the band chosen on the sets tab (#552). The song screen shows the arrangement of the band chosen on
    the sets tab (if it plays from this library) only in its own card, where it
    is also edited; users in several bands of that library choose the band
    there, which also changes the band of the sets tab (#556). The song list (and the song picker of the sets) shows each
    song as written and adds a small hint, marked with the band icon, for songs
    that band has an arrangement for: the band's key, tempo and sequence.
- **Printable set list and set export** (ADR-0013): key, sequence and tempo for the
  set include the arrangement.
- **Copy to band** (ADR-0017): copying a set into another band of the same
  organization keeps its items; the target band's arrangements apply. Copying songs
  into another organization does not copy arrangements (they belong to a band).

### Permissions (ADR-0023)

| Action | Who |
|---|---|
| See a band's arrangements | band members and organization admins |
| Create, change and remove arrangements | band leaders, set planners, organization admins |

### Server and sync (ADR-0004, ADR-0015)

- New synced collection `arrangements`: `band`, `song`, `transpose`, `sequence`,
  `tempo`, sync fields; unique per band and song; the song must belong to the band's
  organization.
- Delta pull per band, like sets; **last writer wins** (like sets): an arrangement is
  small and maintained by a few people, a conflict dialog is not worth it.
- Removing an arrangement is a soft delete. Deleting a song soft-deletes its
  arrangements (like its overlays, ADR-0020).
- Offline: changes go to the outbox like sets; set planners and leaders can prepare
  arrangements without a connection.

### App

- Local table `band_arrangements` (band, song, the fields, revision; key band + song).
- Song screen and live mode in a band context: leaders and set planners get a
  "Band arrangement" section (key, sequence, tempo); members see it read-only.
  "Reset to the song" removes the arrangement.
- The key picker in a set shows the band's key as the reference.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Arrangement layer per band and song** (chosen) | Once per band, applies in every set and on the songs tab; library corrections still reach every band | One more layer, collection and table |
| Status quo: set items only | No work | Repeated in every set; not visible outside sets |
| Personal overlays for the band key | No new concept | Every member sets it; private, not shared |
| A copy of the song per band | Full freedom (also lyrics and chords) | Duplicates; corrections must be repeated; ADR-0017 chose one library to avoid this |
| Arrangement as a full ChordPro text per band | Any change possible | Diverges from the song; corrections of the library get lost |
| Arrangement per organization instead of band | Simpler | Different bands of one organization need different keys |
| Set item transposition stays relative to the song | No change in meaning | Every set must repeat the band's key; the arrangement would only help outside sets |
| Conflict dialog like songs | No lost change | Effort out of proportion for three small fields |
| Capo per band | Guitars of a band agree on one capo | Depends on the instrument and person; stays in the personal overlay (owner) |
| Band notes (one per song or anchored) | Shared hints for the band | Not needed for now (owner) |
| Arrangements only in sets and live mode from a set (chosen since #227) | Songs tab shows the song as written; the band's key is shown in its card | The song screen does not show the song in the band's key |
| Arrangement applied on the songs tab (chosen first, replaced by #227) | The band sees its own key when browsing songs | Confusing: the band's key appears everywhere in the song, as if the song were changed |

## Consequences

- ADR-0006 gets a new layer; set item transposition becomes relative to the band's
  key (unchanged for existing data). ADR-0013 and live mode use the band's key.
- New server collection with rules and migration (ADR-0015), new local table and
  sync part (ADR-0004), UI on the song screen and in live mode, texts in both ARB
  files (ADR-0008).
- The library can be kept clean: band-specific keys and sequences no longer tempt
  anyone to change the shared song.

## Decision log

- 2026-11-17: Proposed with issue #216, following ADR-0023 (band leaders and set
  planners maintain band arrangements).
- 2026-11-17: Owner answers: capo stays **personal**; the **songs tab applies** the
  arrangement of the band chosen on the sets tab, with a label; **no band notes**;
  the arrangement holds a **tempo per band**.
- 2026-11-17: Accepted by the owner.
- 2026-11-17: Implemented (#221). Server: collection `arrangements` (migration
  `1795400000_arrangements.js`, transposition −11…11, tempo 0…400 with 0 = as in
  the song; deterministic record ID per band and song), soft-deleted with its song.
  App: table `band_arrangements` (schema 12), `ArrangementRepository` (an arrangement
  without any change is removed), `ArrangementSync` (pull per band after the sets,
  push after the songs), applied in the set list, the printable/text set list, live
  mode (from a set: the set's band; a single song: the band chosen on the sets tab)
  and on the songs tab. The arrangement is edited on the song screen (card "Arrangement
  of <band>": key, sequence, tempo, back to the song); live mode shows it but does not
  edit it. The set list shows no tempo (it never did), so only key and sequence
  include the arrangement there.
- 2026-11-17: Owner decision (#227): the band's key, sequence and tempo are shown
  and valid **only in the band arrangement**. The song screen (songs tab) shows the
  song as written and the arrangement only in its card; a single song played live
  is played as written. Sets, the set list and live mode from a set still apply
  the arrangement of the set's band.
- 2026-11-17: Owner decision (#233): on the song screen the arrangement moves from
  the card above the song into a **side panel** (end drawer) behind a band icon in
  the app bar, with a dot while the band has an arrangement for the song. The
  song stays visible behind the panel, so changes show at once.
- 2026-11-17: Owner decision (#245): the song list keeps key badge, tempo and
  sequence of the song as written and shows the arrangement of the band chosen on
  the sets tab only as a small hint below the song (band icon, the band's key and
  tempo, its sequence). This refines #227; the song is still never shown in the
  band's key.
- 2026-11-19: Owner decision (#552): a single song played live from the song screen follows the **sequence** of the band chosen on the sets tab (when that band plays from the song's library), so the parts outside it are dimmed or hidden as in a set (ADR-0007). Key and tempo stay as written there; this refines #227.
- 2026-11-19: Owner decision (#556): the band arrangement panel of the song screen lets users in several bands playing from the song's library choose the band. The choice is the band of the sets tab (no second, local choice), so the song list, the song screen, live mode and the sets tab stay consistent. The band icon is shown whenever there is such a choice. This refines #552.
- 2026-12-02: Owner decision (#1406): where the band's key applies (live mode from a set, the set list PDF, a song PDF with the band's arrangement), the **band's and the set's key win** and the personal transposition is ignored; it no longer adds to the band's key. The personal capo still applies on top. Before, a guitarist who chose the band's key D with capo 5 on the song screen got E with B shapes in a set, because band (+2) and personal (+2) were added. Outside a set (songs tab, song screen, a single song played live) the personal key applies as before.
- 2026-12-06: Owner decision (#1592): the key choice of a set item, on the set screen and in live mode from a set, offers **Use as the band's key** to those who may change arrangements, while the item has a transposition of its own. It adds the item's transposition to the arrangement's (stored the shortest way, −5 … +6; sequence and tempo stay) and sets the item's to 0, in one transaction, so the set sounds the same and the next set starts in that key. The band's other sets keep their transposition and follow the new key, as with a change in the band arrangement; the app asks first and names the number of other upcoming or undated sets with the song. The two layers stay: a key chosen without the action is still for this set only. This replaces "live mode shows it but does not edit it" for the key.
- 2026-12-06: Owner decision (#1594): the key choice of a set item names the entry of the band's key **Band** instead of "Original" and the key the song is written in **Original** (in a column of their own after the offset, so the two names line up; "Band · Original" when the band plays the song as written), so both stay visible while keys are tried. Key choices relative to the song (personal key, band arrangement, editor preview) keep "Original".
- 2026-12-06: Owner decision (#1602): in live mode from a set, the key choice changes the set's key only for those who may edit the set (ADR-0023). For everyone else (members, substitutes) it sets a **temporary key**: a transposition relative to the band's key in place of the set item's, held in memory on the device, never stored on the set item and never synced, gone when live mode is left. It is marked: the choice says so and carries the badge of the person, the stage shows "temporary (set: <key>)" next to the key, and the list names the set's key so one tap leads back. Before, the control bar changed the set item for everyone and the server's refusal undid a member's change at the next sync (#1260). The personal transposition of the song screen stays ignored in a set (#1406).
- 2026-12-21: Owner decision (#1937): on the set screen, a key chosen for a set item **becomes the band's key at once** when nothing else follows the band's key for that song: no other upcoming or undated set of the band and no other item of the song in this set. It works as *Use as the band's key* (#1592) without the extra step; the message offers Undo, which brings back the band's key and the item's key from before the choice. When other sets have the song, the choice stays the set's only, as before. Live mode is unchanged: there a chosen key is always for the set (or for now), so trying keys on stage never changes the band. The key choice's hint of past plays leaves out the play of the set itself.
- 2026-12-21: Owner decision (#1944): a key chosen on the set screen becomes the band's key at once only when the song is in **no other set of the band at all**, played sets included. Played sets follow the band's key as well, so counting only upcoming and undated sets changed the key of sets the band had already played.

## Open points

- None.
