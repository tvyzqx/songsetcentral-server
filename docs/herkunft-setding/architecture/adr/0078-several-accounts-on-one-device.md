# ADR-0078: Several accounts on one device with a quick switch

- **Status:** Accepted
- **Date:** 2026-12-06

## Context

Some devices are shared: a tablet of a church or a music school is used by
several people, who play in different bands. Each person has an own account,
because personal adjustments (ADR-0020), annotations (ADR-0032) and personal
settings (ADR-0027) belong to a person and the roles differ per band
(ADR-0023).

The app stores exactly one session (ADR-0016). Changing the person means
signing out and signing in again with email address and password, on a tablet
keyboard, often shortly before a rehearsal or a service. The practical way
around it is one account for the device that is a member of every band, which
gives up everything ADR-0020 introduced for shared devices.

What the client does today (issue #1586):

- **Personal data is separated per user** on the device (`owner_id` on
  overlays, annotations and personal settings) and stays there after signing
  out (ADR-0016), except on web (ADR-0018).
- **One session:** `SecureSessionStore` holds a single entry.
- **Organizations and bands:** what a person sees is derived from the
  memberships stored on the device, so it is separate per person. But a
  refresh (`BandService.store`) treated every band of the person's
  organizations that the server did not send as gone. The server sends a
  member only their own bands, so the refresh of one person hid the bands of
  another person in the same organization, deleted their memberships and
  reported them as no longer available (corrected on 2026-12-06, see the
  decision log). Which bands a person sees as a substitute (ADR-0061) is
  stored once per device.
- **The outbox has no owner** (`sync_outbox`: collection, record ID, version).
  Changes one user made offline are pushed with the token of the next user:
  the server refuses them or records the wrong person.
- Songs, sets and attachments of an organization exist once on the device,
  whoever pulled them.

The last three points are weaknesses of signing out and in on a shared device
already today; a quick switch makes them common instead of rare.

## Decision

1. **Remembered accounts, one active.** A device remembers the sessions of
   several accounts of the configured server. Exactly one is **active**:
   everything the app shows, changes and syncs belongs to it, as with the
   single session today. Accounts are never active at the same time.
2. **Session storage.** Each remembered session is an entry of its own in the
   platform's secure storage (ADR-0016), plus which one is active. Without
   secure storage the app remembers nothing and starts signed out, as today.
   Changing the server URL forgets all remembered accounts, as it signs out
   today.
3. **Adding and removing.** *Add account* signs in a further account (sign in,
   or join with an invitation) and makes it active. *Sign out* becomes
   *Remove account from this device*: it deletes that session; the next
   remembered account becomes active, or the app is signed out. Songs and sets
   stay on the device as after signing out today (ADR-0016). The confirmation
   dialog offers two choices:
   - **Send changes first** (shown and preselected when the account has
     pending changes): the app pushes them before it removes the account. If
     that fails (offline, refused), the account is not removed and the app
     says why.
   - **Also delete this person's adjustments and annotations from this
     device** (not preselected): removes the personal adjustments,
     annotations and personal settings of that account from the device; they
     stay in the account on the server.

   Pending changes that were not sent stay in the outbox under their account
   and are pushed when that person signs in on the device again; personal
   ones are lost if the person chose to delete the personal data.
   Deleting the own account (ADR-0052) removes its session and data as today.
   There is no limit for the number of remembered accounts.
4. **Quick switch.** The overview (ADR-0045) shows the active person in the
   app bar; tapping it lists the remembered accounts (name, and the bands as a
   second line), *Add account* and *Manage accounts* (settings → account &
   sync). Choosing an account switches without a password and returns to the
   overview. There is no switch in live mode. The list has a fixed order
   (by name); the app does not suggest an account.
5. **What a switch changes.** The active user ID changes; with it the personal
   adjustments, annotations and personal settings (theme, language,
   instrument), which are already stored per owner. Device settings (ADR-0027)
   and the local library ("On this device", ADR-0017) belong to the device and
   stay the same for every account.
6. **Organizations and bands per account.** The device stores which
   organizations and bands each account sees, with its roles: the stored
   memberships of the organizations and bands, read for the active account.
   A refresh of one account changes nothing another account of the device
   sees: a band or organization the refreshing account lost stays, with its
   members, for the other accounts that still see it by the stored
   memberships, until their own refresh. A switch shows the view of the
   new account at once, also offline; the next sync refreshes it. The data
   of an organization stays stored once and is shown when the active account
   sees that organization. What no account sees is hidden as today.
7. **Pending changes belong to the account that made them.** An outbox entry
   records its user. Only the entries of the active account are pushed. Before
   a switch the app pushes the pending changes of the current account if the
   server is reachable; otherwise they wait until that account is active
   again, and the account list marks the account ("changes not sent yet").
   A switch is never blocked by pending changes. A record is pushed as a
   whole: if two accounts change the same song or set while offline, the
   account that syncs first also sends the other one's change and is recorded
   as its author. This is accepted; nothing is lost.
8. **Sync.** Only the active account syncs. A switch starts a sync, unless the
   sync mode is manual. When the app starts and the server is reachable, the
   sessions of all remembered accounts are refreshed (sliding expiry,
   ADR-0016), so an account that is used rarely does not expire after 30 days
   as long as the device is used. A session the server rejects is removed
   from the list, and the person signs in again.
9. **Security on a shared device.** Whoever holds the device can act as every
   remembered account, with its roles. This is the purpose on a shared tablet,
   and it is no more than the single remembered session allows today, but for
   more accounts. The sign-in dialog therefore says so when an account is
   added to a device that already remembers one, and *Remove account from
   this device* is one tap away in the account list. A switch is not
   protected by a PIN or biometrics. Nothing changes on the
   server: it enforces the permissions of the token it receives (ADR-0023),
   and no token gains rights through this ADR.
10. **Web client.** Not offered: signing out there deletes the local database
    (ADR-0018), and a browser profile is the browser's way to separate people.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Remembered accounts, one active** (chosen) | Switch in two taps, also offline; keeps personal data per person; no server change | Session store, view per account and outbox owner have to be built; every remembered account is open to whoever holds the device |
| Keep signing out and in | No work | Password on a tablet keyboard at every change; needs the network; the weaknesses above (view, outbox) remain |
| One account per device, member of every band | No work, works today | Everybody shares key, capo, notes and annotations; roles cannot differ per person; against ADR-0020 |
| Several accounts active at once, all syncing in the background | Every account is always up to date | Much more complex sync and error handling; unclear who a change belongs to; no benefit on stage |
| A local database per account | Clean separation, no view or outbox ownership needed | Songs and PDFs of the same organization stored once per account; the local library would have to be shared separately |
| User profiles of the operating system | No work in the app | Android tablets only, slow to switch, not on iOS or in one Windows session |
| Switch protected by a PIN per account | Protects an admin account on a shared device | Another secret to forget; weak protection without device encryption per account; whoever does not want an account open on a shared device does not add it there; can be added later |
| No switch while the active account has pending changes | Every change is pushed by its author | The device is blocked for everybody else while offline |
| Suggest the account from the lineup of the next set (ADR-0061) | The right person is one tap away | More logic and UI for a list of a few names; can follow as an issue of its own |

## Consequences

- Client only: session store, the cached view of organizations and bands, the
  outbox (new column, schema migration) and the UI. No server change, no new
  dependency, no change to the permission matrix (ADR-0023).
- Fixes the two weaknesses of changing accounts that exist today: the bands
  of the previous person shown while offline, and pending changes pushed as
  the wrong person.
- New UI texts in all languages, a screenshot and a website page section
  (ADR-0030); tests for switching offline, for pending changes of an inactive
  account and for expired sessions.
- A remembered account that leaves all bands of the device's organizations
  still has a session until someone removes it or the server rejects it.
- ADR-0016 keeps describing a single session and refers to this ADR for
  several of them (decision log entry of 2026-12-06).

## Decision log

- 2026-12-06: Proposed after the owner's question about people sharing one
  device across bands (issue #1586).
- 2026-12-06: Open points answered by the owner (#1586):
  - No PIN or biometrics before a switch, also not for admin accounts.
  - Two accounts changing the same record offline is accepted; a switch is
    never blocked by pending changes.
  - No limit for the number of remembered accounts.
  - The app does not suggest an account from the lineup in the first version.
  - Removing an account asks whether to delete that person's adjustments and
    annotations from the device too, and offers to send pending changes
    first.
- 2026-12-06: Accepted by the owner. Implementation: pending changes per
  account #1588, organizations and bands per account #1589, several sessions
  #1590, account switch and account list #1591.
- 2026-12-06: Decision 7 implemented in the data layer and the sync engine
  (#1588, schema 52): `sync_outbox.user_id` is part of the key, so two
  accounts can each have a pending change of the same record; after a push
  the entries other accounts have for that record are removed, because the
  record went as a whole. A change made while nobody is signed in, and every
  entry from before schema 52, has no account and is pushed by the next
  account that syncs. The number of pending changes the app shows counts
  those of the signed-in account. Pushing before a switch and the mark in
  the account list follow with #1590 and #1591.
- 2026-12-06: Decision 6 implemented (#1589), and the context corrected: the
  view was already separate per person through the stored memberships, so
  no new table and no migration were needed. The defect was the refresh,
  which now hides only bands the refreshing user could see before (their own
  bands; all bands of the organization for its admins). A band or
  organization a person lost is still hidden for everybody on the device
  until a person who still sees it refreshes. Substitute bands are stored
  once per device and follow in #1604.
- 2026-12-06: Decisions 1 to 3, 5 and 8 implemented below the UI (#1590):
  - The session of the active account stays where it was
    (`setding.session`), so an older app version still finds it; every
    other remembered session is an entry `setding.session.<user ID>`, with
    the list of their IDs in `setding.sessions`. The web client remembers
    none.
  - Signing in, or creating an account, while signed in adds the account
    and keeps the one signed in so far as a remembered one; a wrong password
    changes nothing.
  - A switch needs no request. `SyncController.switchAccount` pushes the
    pending changes of the account signed in so far first; the sync of the
    new account starts as after signing in.
  - Removing the signed-in account makes the next remembered one (by name)
    the signed-in one. A signed-in session the server **rejects** signs out
    instead, and the remembered accounts stay for a switch: the device does
    not become another person without anybody choosing it.
  - Signed out with remembered accounts, the app keeps talking to their
    server.
  - The account list and the switch on the overview follow with #1591; a
    band one account lost stays for the others with #1609.
- 2026-12-06: Decisions 3, 4, 7 (the mark) and 9 implemented in the UI
  (#1591):
  - The overview shows the signed-in person in its app bar, before the band
    switcher; below 600 px width only the icon, so the title and the band
    switcher keep their place on a phone (the menu names the person). The
    menu lists the accounts with their bands (the e-mail address while an
    account has none on the device) and the mark *Changes not sent yet*.
  - Settings → account & sync lists the other accounts (a tap switches, a
    button removes) and *Add account*. *Add account* opens the sign-in
    screen (sign in or create an account); joining with an invitation link
    keeps its own way in.
  - *Send changes first* for an account that is not signed in: the app
    switches to it, pushes, removes it and switches back, because only the
    signed-in account can push (decision 7). If the push fails, or the
    server refuses a change, the account stays and the dialog says why.
  - Deleting the personal data of an account also resets its sync cursors
    for the personal collections, so the data comes back from the server
    when the person signs in on the device again.
  - The web client keeps *Sign out* (decision 10).
- 2026-12-06: Open point resolved, decision 6 without its exception
  (#1609): a band or organization one account lost stays for the other
  accounts of the device (the signed-in and the remembered ones) that still
  see it by the stored memberships: members of the band, organization
  admins for all bands of the organization, members of the organization.
  Only the memberships of the account that lost it are removed. With no
  such account it is hidden as before; an account that was removed from
  the device does not count. A closed organization (ADR-0044) is still
  removed for everybody.
- 2026-12-06: Open point resolved, substitute bands per account (#1604,
  schema 53): the bands an account sees only as a substitute (ADR-0061) are
  stored per account, a substitute sees only the sets whose lineup has
  them, and the lineup sync of one account deletes nothing another account
  of the device still sees. Removing an account from the device forgets
  its substitute bands. Details in the decision log of ADR-0061. With this,
  decision 6 holds for substitutes too.
- 2026-12-09: Fix of decision 3 (#1692): *Add account* → *Join with
  invitation* opened the join screen for the account signed in, which then
  said "already a member" or joined that account instead of a new one. The
  join screen opened from *Add account* now ignores the account signed in
  when it opened: it offers *Create account* and *I already have an
  account* with the invitation, and only the further account that signs in
  there joins. An invitation link opened while signed in elsewhere (deep
  link, settings) still joins the account signed in.
- 2026-12-11: Fix of decision 8 (#1779): switching accounts quickly mixed up
  their personal settings. A sync run belongs to the account it started
  with, but the session is shared, so a switch during a run made the rest
  of the run pull the new account's settings into the old one's and send
  the old one's changes with the new session. The signed-in account now
  changes (switch, sign-in, sign-out, removal, deletion) only while no sync
  runs, and no sync starts during the change (`SyncGate`); pulls of
  personal records (settings, adjustments, annotations) also drop records
  of another user.
- 2026-12-16: Repair of devices hit by #1779 (#1803): the settings of one
  account stored as another's carry the revision of the wrong record, which
  is often higher (revisions count server-wide), so the account's own
  settings were never pulled again and it kept, for example, the accent
  colour of the other account. The upgrade to schema 60 marks the settings
  of every account as to be loaded again (revision -1): the next sync
  replaces them by the server's, except for changes not sent yet. The
  cursors of the adjustments and annotations are reset too.
- 2026-12-16: Fix of the session refresh at app start (#1810): an answer
  that came after a switch brought the previous account back (or, refused,
  signed the new one out), and one after a removal remembered the account
  again. The refresh runs on a client of its own, and its answer counts
  only while the session it was asked for is still the stored one.

## Open points

- None.
