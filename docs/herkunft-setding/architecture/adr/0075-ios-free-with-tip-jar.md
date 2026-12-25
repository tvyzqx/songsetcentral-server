# ADR-0075: setDING is free on iOS, with a voluntary tip jar

- **Status:** Accepted
- **Date:** 2026-12-01

## Context

iOS reaches users through TestFlight (ADR-0073) and, later, the App Store. The
Apple Developer Program costs the owner 99 USD a year (about CHF 85); the owner
wants iOS to cover that fee. Every other channel is free: Android (Google Play,
ADR-0067, and the APK), Windows, Linux, macOS (GitHub Releases, ADR-0072), the
web client, and the code is MIT licensed.

Forces:

- setDING is a tool for a whole band. Members on different platforms use the
  same sets; a price that only some of them pay, and that falls on members who
  only play along, is a barrier exactly where the app spreads.
- The app is useless without an invitation to an organization on a server. A
  paid download that shows only a sign-in screen invites bad reviews and refunds.
- TestFlight is always free for testers, so a store price is easy to avoid and
  would make TestFlight a second, free distribution channel.
- Apple does not let individual developers link to outside donations from an
  iOS app (App Review guideline 3.1.1); money inside the app goes through
  in-app purchases.
- Selling anything on the App Store (a price or an in-app purchase) needs the
  Paid Apps Agreement (bank, tax forms) and makes the owner a **trader** under
  the EU Digital Services Act, whose contact details the EU stores show.

## Decision

- **The iOS app is free** in the App Store, like every other channel.
- A **voluntary tip jar**: three **consumable** in-app purchases (about CHF 3,
  6 and 12; product IDs `app.setding.tip.*`), offered in a small "Support
  setDING" entry. A tip **unlocks nothing**; it is thanked and finished. Prices
  and their localised display come from the store, never from the app.
- The entry is shown **only in iOS builds from the App Store**: not on Android,
  desktop or web, not in TestFlight or pre-release builds (where purchases run
  against the sandbox and would only confuse testers).
- Implemented with the Flutter `in_app_purchase` plugin (StoreKit), behind an
  interface with a fake for tests.
- **Deferred** (2026-12-02): for now the apps contain **no tip jar** and no
  in-app purchase, so the owner is not a trader and the stores show no name or
  address. The App Store release does not wait for it. A finished
  implementation is kept on the branch `feat/1394-ios-tip-jar` (PR #1436,
  closed) for when the owner wants it.
- The owner signs the Paid Apps Agreement, joins the App Store Small Business
  Program (15 % commission instead of 30 %) and declares trader status. Apple
  collects and remits VAT in most countries; income tax on the proceeds is the
  owner's own matter.
- The website may point to other ways to support the project; the store apps
  (App Store, Google Play) do not link to them. The builds outside the stores
  do (decision log, 2026-12-04).

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Free with a tip jar** (chosen) | No barrier for band members, consistent with every other channel, no refunds for an app that needs an invitation, allowed by App Review | Income uncertain; StoreKit code, six languages, screenshots, sandbox testing |
| Paid upfront (e.g. CHF 3) | No code in the app, predictable per download (about CHF 2.35 net, about 40 sales a year cover the fee) | Every band member pays first; buyers without an invitation get nothing; free on TestFlight and every other platform anyway; Family Sharing does not cover bands |
| Subscription | Recurring income | Apple expects ongoing added value; out of place for an open source app with no extra service |
| Free, donation link only on the website | No code, no agreement with Apple | Users of the iOS app never see it; a link in the app is not allowed |
| Free, fee paid by the owner | Nothing to do | Does not meet the owner's wish |

## Consequences

- iOS users get the same app as everyone else; tips are optional.
- The owner must keep the Paid Apps Agreement and its tax forms valid, and the
  EU stores show the owner's contact details (a business address or post box
  is possible).
- The app gets a platform-specific feature: the iOS build needs to know whether
  it runs from the App Store (not TestFlight, not a pre-release).
- New UI texts in all languages, a screenshot and a website section (ADR-0030);
  the privacy policy says that Apple processes the payment and setDING
  receives no payment data.
- If tips do not cover the fee, the decision can be revisited (for example a
  price for a later "pro" feature); that would be a new ADR.

## Decision log

- 2026-12-01: Proposed (#1394) after the owner's wish to cover the Apple
  Developer Program fee on iOS.
- 2026-12-01: Accepted by the owner.
- 2026-12-02: Deferred by the owner (#1394): selling in-app purchases makes
  the owner a trader whose name and address the App Store (EU Digital
  Services Act) and Google Play show, which the owner does not want yet. The
  apps stay free without a tip jar and are published without trader status.
  The implementation (PR #1436, closed, branch `feat/1394-ios-tip-jar`) had
  extended the tip jar to Google Play installs on the owner's decision and
  showed it in TestFlight too, because App Review runs the build against the
  sandbox like TestFlight and must find the purchases; it put the section
  *Support setDING* in *Storage & info* and told installs from Apple apart by
  the receipt of a release build. Taking it up again reopens these points.
- 2026-12-04: Instead, tips go through **Ko-fi** outside the apps (owner
  decision, #1394): the page *Support setDING* of the website
  (`/support/`, `/en/support/`) links to `ko-fi.com/setding`, and so does the
  repository's `FUNDING.yml`; the Ko-fi page carries the project name, not
  the owner's. Ko-fi takes no fee on one-off tips and needs no account from
  the person who tips. Only
  the start page links to the support page, never the navigation, the
  footer or a page the app opens, so the apps do not lead to an outside
  payment (App Review guideline 3.1.1); `website/src/support.test.ts`
  checks it. The privacy policy names Ko-fi without linking to it.
- 2026-12-04: The start page also shows a floating button at the bottom
  right that leads to *Support setDING* (owner's wish, #1394): our own link
  and cup icon, not Ko-fi's widget, which would load Ko-fi's script on every
  visit, and not Ko-fi's logo, a trademark without an MIT-compatible licence.

- 2026-12-04: The builds **outside the stores** link to *Support setDING*
  (owner decision, #1394): the release builds from GitHub (Linux, APK,
  Windows, macOS) with `--dart-define=SETDING_SUPPORT_LINK=true`, and the
  web client, which no store distributes. The Google Play bundle and the
  iOS build never set the flag (`tool/test_release_support_link.py`), and
  the app ignores it on iOS and in installs from Google Play
  (`app/lib/support/support_link.dart`). They show the entry *Support
  setDING* in *Storage & info → Help & info* and, once, a hint at a start
  (a snackbar with the action *Support*) after at least ten starts and
  fourteen days since the first one, only while the main navigation is on
  top, never in live mode. The pages the store apps open still do not link
  to the support page.

## Open points

- When to take the tip jar up again (needs the trader status of the owner).

- The exact tip amounts and product names.
- Where the "Support setDING" entry sits (settings, about dialog).
- How the app tells an App Store build from TestFlight reliably (receipt or
  `AppTransaction.environment`, or a build flag of the Release workflow).
