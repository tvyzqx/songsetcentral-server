# ADR-0073: Signed iOS builds through TestFlight

- **Status:** Accepted
- **Date:** 2026-11-29

## Context

ADR-0072 builds iOS every night, but only unsigned: a device build as a compile
check and a simulator build. A real iPad needs a signed build. The owner wants
band members to install setDING on their iPads, the way Android testers use the
Play internal track (ADR-0067) or the APK.

Apple has no minimum tester count before an App Store release (unlike Google
Play's closed test for personal accounts), but every build that leaves the
developer's own devices goes through Apple: TestFlight for tests, App Review for
the App Store. Both need the Apple Developer Program (99 USD/year). Outside the
store there is only ad hoc distribution: devices are registered by UDID, at
most 100 per device type and year, and the profile has to be rebuilt for each
new device.

The development machines run Linux, so signing must work entirely on GitHub's
macOS runners (ADR-0072), without a Mac keychain kept by hand.

## Decision

- **Distribution through TestFlight.** The Release workflow (ADR-0021) gets an
  `ios` job that builds a signed IPA and uploads it to App Store Connect. The
  owner releases a build to the TestFlight groups. **External testers** (up to
  10,000, by e-mail or public link) are the band members; the first build of
  every version goes through Apple's Beta App Review, with the demo account on
  the test server.
- **Pre-releases and final releases** (ADR-0069) both go to TestFlight;
  pre-release builds point at the test server, as on Android. Submitting a
  version to the **App Store** stays a manual owner step (outward-facing,
  git-workflow section 9).
- **The build of an App Store version is attached by a workflow, never picked
  by hand** (#1641). A pre-release and its final release share the iOS version
  (Apple takes only `X.Y.Z`), so App Store Connect offers the builds of both.
  The workflow `appstore.yml` (started by hand with the final version) takes
  the build number from the Release workflow run of the final tag, creates the
  App Store version if needed and attaches that build through the App Store
  Connect API (`tool/release/appstore_version.py`); it refuses a version with
  a suffix and never submits for review. Its check mode reports the build a
  version has and fails on any other than the final one.
- **Automatic signing with the App Store Connect API key**: `xcodebuild
  -allowProvisioningUpdates` with `-authenticationKeyPath/-ID/-IssuerID`, and
  a **cloud-managed distribution certificate**. No `.p12`, no provisioning
  profile, no keychain import in CI; nothing in the repository expires. The
  key and the team ID are secrets of a GitHub environment `app-store`; the team
  ID is set at build time, not committed.
- **Build number:** the Release workflow's run number, the one counter of all
  platforms (git-workflow section 10); TestFlight requires it to grow within a
  version, which it does.
- **Upload** with `xcrun altool --upload-app` and the same API key.
- **Project prerequisites:** `ITSAppUsesNonExemptEncryption = NO` (the app only
  uses HTTPS, which is exempt), an app privacy manifest
  (`PrivacyInfo.xcprivacy`) for the required-reason APIs the app itself uses,
  a usage description for every protected API a plugin links, an app icon
  without alpha.
- `ios.yml` stays unsigned and needs no secrets, so its scheduled runs and
  runs on branches never touch the Apple account.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **TestFlight, automatic signing with the API key** (chosen) | One secret set, no certificate or profile to renew, nothing to do on a Mac, up to 10,000 testers | Needs an API key with enough rights for cloud-managed certificates; Beta App Review for the first build of each version; builds expire after 90 days |
| TestFlight, manual signing (`.p12` and profile as secrets) | Independent of cloud-managed signing, well-known | Certificate and profile expire every year; a temporary keychain in CI; more secrets |
| fastlane (`match`, `pilot`) | Handles certificates, upload and tester groups | Ruby toolchain and an extra repository or storage for `match`; more than one app needs |
| Ad hoc builds as release assets | No Apple review | Every iPad registered by UDID, at most 100 per year, a new build per new device |
| Only the App Store | One channel | Every build through App Review; no way to test a pre-release before users get it |

## Consequences

- Band members install TestFlight and setDING from an invitation link; updates
  arrive through TestFlight. A build stops working after 90 days, so a band
  that wants iOS needs a release at least that often, or the App Store later.
- The owner pays the Developer Program and keeps the API key; revoking the key
  stops uploads, not installed builds.
- The demo account on the test server must stay valid for Beta App Review.
- The website's installation page gets an iOS section (TestFlight link).
- A later App Store release builds on the same job; only the submission is new.

## Decision log

- 2026-11-29: Proposed (#1351, owner setup #1350), resolving ADR-0072's open
  point "signed iOS builds and TestFlight".
- 2026-11-29: Accepted by the owner.
- 2026-12-01: Pricing for the App Store release decided in ADR-0075 (#1394):
  free, with a voluntary tip jar.
- 2026-12-02: The tip jar of ADR-0075 is deferred; the App Store release is
  free without in-app purchases.
- 2026-12-01: Implemented (#1351), with these details:
  - The secrets are **repository secrets**, like Google Play's, not a GitHub
    environment (owner's choice): forks do not get them and only maintainers
    start the workflow.
  - The app is **archived unsigned** and signed on export
    (`xcodebuild -exportArchive`, automatic signing, `ExportOptions.plist`):
    archiving with automatic signing would need a development profile, which
    needs registered devices.
  - Every run, test builds included, **validates** the IPA with App Store
    Connect; tags upload after the GitHub Release, a manual run with the
    input `testflight`.
  - Usage descriptions: the **microphone** (the camera plugin of the QR
    scanner links audio capture); not Bluetooth, since the MIDI plugin's
    Apple part uses CoreMIDI only. No app privacy manifest: the app's own
    native code uses no required-reason API.
  - The update hint is off on iOS (ADR-0036): it pointed to GitHub releases.
  - The API key has the role *Admin*.
  - The iOS version is `X.Y.Z` without the pre-release suffix (Apple
    refuses `1.3.0-beta.1`); the build number tells the builds apart.
- 2026-12-06: The `ios` and `testflight` jobs run on GitHub's image
  `xcode-27` (#1576, ADR-0072): the upload of build 65 brought the warning
  ITMS-90725, from April 2027 App Store Connect takes only builds with the
  iOS 27 SDK.
- 2026-12-07: App Store version 0.27.0 was released with build 65, the build of
  the pre-release `v0.27.0-beta.1` (test server as the default, and without
  the commits merged before the final tag), picked by hand next to build 67
  of the final release; 0.27.1 replaced it (#1640). Owner decision (#1641):
  the build is attached by the workflow `appstore.yml` from the final tag's
  release run instead. "TestFlight Internal Only" builds for pre-releases
  were considered and dropped: all iOS testers are external. Not yet run
  against App Store Connect when this was written.
- 2026-12-16: The tuner (ADR-0085) uses the microphone; the usage description says so.

## Open points

- App Store release (App Review, store listing, screenshots in the App Store
  sizes, privacy labels) and when to do it.
- Whether an API key with the role *App Manager* suffices for cloud-managed
  signing (the key in use is *Admin*).
- Automating the TestFlight group assignment through the App Store Connect API.
