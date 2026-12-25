# ADR-0080: The macOS release is signed with Developer ID and notarised

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

The macOS desktop app (ADR-0072) is a release asset
(`setding-X.Y.Z-macos.zip`), **signed ad hoc and not notarised**. Gatekeeper
therefore refuses the first start of a downloaded copy until the user finds
*Open Anyway* in *System Settings → Privacy & Security*. For band members who
are not technical this is the hardest step of the installation, and it looks
like a warning against the app.

ADR-0072 left notarisation as an open point because it needs the Apple
Developer Program. That has changed: the owner is a member, the iOS app is in
the App Store, and the Release workflow already holds an App Store Connect API
key (`APP_STORE_CONNECT_API_KEY`, `…_KEY_ID`, `…_ISSUER_ID`, `APPLE_TEAM_ID`)
with which Xcode signs iOS automatically (ADR-0073).

Constraints:

- The development machines run Linux; everything Apple-specific runs on
  GitHub's macOS runners (image `xcode-27`).
- The app updates itself by swapping the `Contents` of its bundle with those of
  the release zip (#1349), so the zip and its name must stay.
- The app runs without the App Sandbox: the automatic backup folder is a plain
  directory (ADR-0054), the lyrics projection runs a local server (ADR-0068).
- No signing file is kept in the repository; secrets live in GitHub.

## Decision

1. **Distribution stays outside the Mac App Store**, as files of the GitHub
   Release: a disk image to install from (`setding-X.Y.Z-macos.dmg`, decision
   log 2026-12-10) and the zip the self update downloads. The App Sandbox
   stays off; nothing changes in what the app may do.
2. **The `macos` job of `release.yml` signs the app with a *Developer ID
   Application* certificate** of the owner's team and a secure timestamp, for
   the app, its frameworks and the libraries of the build hooks alike, and
   with the **hardened runtime** for the app (it applies to the process, so
   the notary service asks it of executables only). The release build is compiled ahead of
   time, so the release entitlements need no exception of the hardened runtime
   (no JIT, no unsigned memory, no disabled library validation).
3. **The job notarises the app** (`xcrun notarytool submit --wait`, with the
   App Store Connect API key already used for iOS) and **staples the ticket**
   to the bundle (`xcrun stapler staple`). Only then are the final zip, its
   SBOM and `SHA256SUMS` made, so the published zip contains the stapled app
   and a first start works offline. The disk image is made from the stapled
   app, signed with the same certificate, notarised and stapled itself.
4. **The job fails unless the result is accepted**: `codesign --verify --deep
   --strict`, the team ID in the signature, `spctl --assess --type execute`
   and `stapler validate`, next to the existing check of the architectures.
5. **The certificate is created by the owner and kept as a `.p12` in the
   GitHub secrets** (`MACOS_DEVELOPER_ID_P12_BASE64`, `…_PASSWORD`), imported
   into a temporary keychain of the job; the app is archived and exported with
   `xcodebuild -exportArchive` (method `developer-id`, manual signing). A
   cloud-managed certificate like on iOS, which would keep no key anywhere,
   was the first choice and is not possible: Apple refuses the API key for
   cloud-managed Developer ID certificates (decision log, 2026-12-08).
6. **Signing happens where the secrets are, and only there.** Tags and manual
   runs of `release.yml` sign and notarise; `ios.yml` (nightly, branches) keeps
   building ad hoc without secrets, as the compile check and test build of
   ADR-0072. A run without the certificate (a fork) falls back to ad hoc and
   says so instead of failing. The hardened runtime is switched on for the
   signed build only (on the `xcodebuild` command line), so the ad-hoc builds
   stay as they are.
7. **The self update checks who signed the update.** Today it accepts every
   intact signature (`verifyMacApp`); with a real identity it requires the
   team's Developer ID (`codesign --verify -R` with the team ID as the
   designated requirement). An installed ad-hoc copy still checks only that
   the signature is intact, so it can update to the first signed release; from
   then on the requirement applies. The team is read from the signature of
   the running app, not written into the code.
8. **The session stays in the login keychain.** The data protection keychain
   would need a keychain access group and with it a provisioning profile in
   the bundle; nothing is gained for a desktop app that already works.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Developer ID and notarisation, outside the Mac App Store** (chosen) | The downloaded app starts with a double click; no change to sandbox, backup folder, projection server or self update; uses the membership and the API key that exist | A few minutes more per release build (notarisation); the hardened runtime must be tested with every plugin |
| Stay ad hoc | Nothing to do, no dependency on Apple's notary service | *Open Anyway* stays the hardest step of the installation; the self update cannot tell the owner's build from any other |
| Mac App Store | Installation and updates by the store, found next to the iOS app | App Sandbox with security-scoped bookmarks for the backup folder, entitlements for client and server sockets, no self update, App Review for every release, a second distribution channel to keep; rejected in ADR-0072 for these reasons |
| iOS app on Apple silicon Macs (*Designed for iPad*) | No work: a setting of the iOS app in App Store Connect | Apple silicon only; an iPad app in a window (no desktop behaviour: backup folder, menus, window size); can exist next to the chosen option |
| Cloud-managed Developer ID certificate (automatic signing with the API key, as on iOS) | No certificate and no private key stored anywhere, renewed by Apple | Not possible: `exportArchive` fails with "Cloud signing permission error" for the API key (role *Admin*); the access can only be given to people, not to keys |
| A `.dmg` or `.pkg` instead of the zip | Familiar *drag to Applications* window | The self update is built on the zip, and every installed copy looks for it; chosen in addition to the zip instead (decision log, 2026-12-10) |

## Consequences

- Installation on macOS becomes: open the disk image, drag setDING to
  *Applications*, open (first unpack and move, until 2026-12-10). The
  handbook's installation page (de and en) loses the *Open Anyway* steps for
  new releases and keeps a short note for older ones.
- Releases depend on Apple's notary service: when it is down or rejects the
  app, the `macos` job fails and with it the release build. The job prints the
  notary log (`notarytool log`) so the reason is in the run.
- The signature's identity is stable from release to release. The login
  keychain and the privacy permissions of macOS are bound to it instead of to
  the hash of one build.
- **Transition:** the first signed release replaces an ad-hoc copy through the
  self update. The keychain entry of the session was made by the ad-hoc app, so
  macOS may ask once for the login password, or the user signs in again. This
  is tested before the release and mentioned in the release notes.
- A Developer ID certificate is valid for five years; apps signed and
  timestamped before it expires keep running. The owner renews it before then
  ([releases.md](../../development/releases.md#macos)). Its private key is a
  repository secret, like the Android release key.
- The Apple team ID becomes visible in the signature of a public download (it
  is not a secret; the workflow keeps reading it from `APPLE_TEAM_ID`).
- The test builds of branches from `ios.yml` stay ad hoc and still need
  *Open Anyway* ([apple-builds.md](../../development/apple-builds.md)).

## Decision log

- 2026-12-08: Proposed (#1652), after the owner joined the Apple Developer
  Program and the iOS app reached the App Store; takes up the open point
  "Notarisation" of ADR-0072.
- 2026-12-08: Accepted by the owner. Not implemented yet.
- 2026-12-08: **The certificate is a `.p12` secret, not cloud-managed**
  (#1654). The test run of the Release workflow archived the app, but
  `xcodebuild -exportArchive` with automatic signing and the API key of
  ADR-0073 (role *Admin*) failed: "Cloud signing permission error: You haven't
  been given access to cloud-managed distribution certificates". Decision 5
  named this fallback; it is now the decision.
- 2026-12-09: **Decisions 2 to 6 are implemented** in the `macos` job of
  `release.yml` (#1654). A test build was signed, accepted by the notary
  service, stapled and assessed by Gatekeeper as *Notarized Developer ID*.
  The hardened runtime is required on the app only: the frameworks of the
  build hooks are signed without it, and the notary service accepts that. The
  first two submissions of the team stayed *In Progress* for hours, the third
  was accepted within minutes; the job waits 30 minutes and tells a timeout
  from a rejection. A manual run with `macos_only` builds only this job.
- 2026-12-09: **Decision 7 is implemented** (#1655): before the swap the self
  update reads the team of the running app's Developer ID signature
  (`codesign -dvv`) and verifies the update against the requirement "Developer
  ID certificate of this team" (`codesign --verify -R`); an ad-hoc signed app
  checks the integrity only. Tested with the real tools on the signed app in
  the `macos` job of `release.yml`.

- 2026-12-10: **A disk image next to the zip** (#1705, owner decision): the
  release gets `setding-X.Y.Z-macos.dmg` with `setDING.app` and a link to
  `/Applications`, the familiar *drag to Applications* window, and the
  handbook and the download table of the release text point to it. The zip
  stays a release asset under its name, because the self update downloads it
  and every installed copy looks for it; replacing it would strand them. The
  image is made from the stapled app, signed with the Developer ID
  certificate (`codesign --timestamp`), notarised and stapled, and gets an
  SBOM of its own (ADR-0037). `tool/release/macos-notarise.sh` submits both
  files. The test builds of `ios.yml` get an unsigned disk image too.

## Open points

- What does an installed ad-hoc copy do with its keychain entry after the
  update to a signed build: nothing, one prompt, or a new sign-in?
- Make the iOS app available on Apple silicon Macs as well, or keep it off so
  that Mac users find only the desktop app? (owner decision)
- Sign the Windows setup too (SmartScreen, `releases.md`)? Not part of this
  ADR.
