# ADR-0071: Renovate for dependency updates

- **Status:** Accepted
- **Date:** 2026-11-28

## Context

The project uses every external library in its newest version
([`dependencies.md`](../../development/dependencies.md)). Today this works by
hand: `tool/check-deps.sh` finds outdated Dart/Flutter and npm packages, the
SBOM's Gradle plugin, the server image's base image and the check tools of
`tool/fetch-tool.sh`; `make upgrade` raises the packages; `make upgrade-guard`
keeps two sessions from raising libraries at the same time (#995). The nightly
full check (#1249, ADR-0010) fails on an outdated library and opens an issue.

Gaps and costs of this:

- Nothing checks the versions of the **GitHub Actions** in
  `.github/workflows/` (`actions/checkout@v7`, `subosito/flutter-action@v2`, …)
  or the pinned commit of `r0adkll/upload-google-play`.
- **Flutter** (`FLUTTER_VERSION`) and **PocketBase** (`PB_VERSION`, ADR-0004) in
  the `Makefile` are raised only when someone thinks of it.
- Every upgrade needs a session to notice it, run `make upgrade`, open the PR
  and run the gate.

The owner asked (2026-11-28) for a bot that opens the upgrade PRs.

Forces:

- **One upgrade at a time.** `upgrade-guard` stops when an open PR changes a
  dependency file; many bot PRs at once would block every agent's
  `make upgrade` and conflict in the lock files.
- **Deliberate pins** are marked with a `# Pinned …` comment in `pubspec.yaml`
  (`pocketbase`); a bot does not read comments.
- **Checksums:** `tool/fetch-tool.sh` pins ShellCheck and geckodriver with their
  SHA-256 sums; raising only the version breaks the download check.
- **The local gate is binding** (ADR-0010): CI on PRs is manual, so a bot PR is
  only merged after a green local `make check`.
- The repository is public on GitHub; the licence of new transitive
  dependencies must stay MIT-compatible (AGENTS.md).

## Decision

- **Renovate** (hosted GitHub App by Mend, free for public repositories)
  opens the dependency PRs. The owner installs the app for
  `setDING/setDING` only; the configuration is `renovate.json` in the
  repository root.
- **One grouped PR per week** for everything that is not a major version
  (schedule: Monday early morning, Europe/Zurich), so it is one upgrade PR in
  the sense of `upgrade-guard`. Major versions get their own PR each, because
  they may need code changes.
- **Covered:** `pub` (all four `pubspec.yaml`, with `pubspec.lock`), `npm`
  (`website/`), GitHub Actions (also commit-pinned ones, kept pinned with the
  version as a comment) and the JDK of `setup-java`, the server image's
  `Dockerfile` (digest),
  Gradle (the SBOM's CycloneDX plugin), and through custom regex managers
  `FLUTTER_VERSION`, the Caddy version of `tool/fetch-tool.sh` and the digests
  of the QEMU and BuildKit images in `release.yml`.
- **Not covered, stay by hand:** the pinned packages (`pocketbase`;
  `ignoreDeps` in `renovate.json`), `PB_VERSION` (pinned with the
  `pocketbase` package, ADR-0004), ShellCheck and geckodriver (checksums),
  the Android build files in `app/android/` (Android Gradle plugin, Kotlin;
  they follow Flutter) and the SDK constraints of the pubspecs.
  A test keeps the `ignoreDeps` list equal to the `# Pinned` lines of the
  pubspecs, so a new pin cannot be forgotten in one of the two.
- **Dependency Dashboard** issue on (Renovate's overview of pending and
  ignored updates); no automerge.
- **Merging:** an agent picks up the PR like any other: rebase if needed,
  `make check` (a pubspec change makes the dependency check strict), squash
  merge with the owner's identity and the `Co-Authored-By` trailer in the merge
  commit. A failing PR is fixed on its branch or left with a comment.
- **Grace period of 10 days** (2026-11-28): a new release must be taken over
  within 10 days of its publication, not at once. `tool/check-deps.sh` dates
  each outdated library by its first newer release; full runs (`make
  check-full`, `make release-gate`, the nightly check) fail only on releases
  older than 10 days, a branch that changes a dependency file stays strict (it
  takes every release there is), other changes only warn. **Security updates**
  get Renovate's PR at once (`vulnerabilityAlerts` outside the schedule, OSV
  alerts on).
- `make upgrade` and the nightly full check stay as the safety net; the
  nightly issue turns up only for a release Renovate's PR missed for longer
  than the grace period.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| Keep it by hand (`make upgrade` + nightly issue) | No new tool, no third-party app with write access | GitHub Actions and the Makefile versions stay unchecked; every upgrade needs a session to start it |
| Dependabot | Built into GitHub, no app to install; pub, npm, Actions, Docker, Gradle | No custom managers: `FLUTTER_VERSION` and `tool/fetch-tool.sh` stay unchecked; grouping across ecosystems is limited, so several PRs at once trip `upgrade-guard`; no dashboard |
| **Renovate, hosted app** (chosen) | Custom regex managers, one grouped PR across all ecosystems, schedule, dependency dashboard, ignore list | A third-party app with write access to the repository; configuration to keep in sync with the pins |
| Renovate self-hosted in a GitHub Action | No third-party app; could run `postUpgradeTasks` (e.g. update the checksums) | A token with write access as a secret, a workflow to maintain, more setup than the app |

## Consequences

- Upgrades arrive without someone noticing them first; the GitHub Actions and
  Flutter get raised regularly.
- The owner installs and may uninstall the Renovate app (a "human must decide"
  case: store and repository access, git-workflow section 9).
- `renovate.json` and the pins must stay in sync (tested).
- Renovate's PR is authored by its bot; the squash merge still carries the
  owner's identity. Its commits are not GPG-signed by the owner, which the squash
  merge covers.
- `upgrade-guard` treats Renovate's open PR as a running upgrade, so sessions
  wait for it instead of upgrading in parallel.
- `dependencies.md` describes the weekly PR and what stays by hand.

## Decision log

- 2026-11-28: Proposed (#1251) after the owner asked for a bot for version
  upgrades and chose Renovate over Dependabot.
- 2026-11-28: Accepted by the owner. Next: the owner installs the Renovate
  GitHub App; `renovate.json`, the pin test and `dependencies.md` follow in
  their own PR (#1251).
- 2026-11-28: The owner installed the Renovate app; `renovate.json`, the pin
  test (`tool/test_renovate_config.py`) and the section in `dependencies.md`
  landed (#1251). The Google Play action carries its version as a comment so
  Renovate can raise its commit pin.
- 2026-11-28: After the first Dependency Dashboard (#1296, #1297):
  `managerFilePatterns` only add to Renovate's defaults, so `app/android/` and
  the pubspec SDK constraints are now excluded by `packageRules`; the JDK of
  `setup-java` and the CI image's Node join the scope (raised to JDK 25 and
  Node 26 in the same PR; the Android bytecode target stays at 17); every
  update is typed `chore(deps)` (`config:recommended` typed some `fix`).
- 2026-11-28: **10-day grace period** (#1298, owner decision). With a weekly
  PR, the nightly full check would fail on every new release until the next
  Monday and open the *nightly full check failed* issue, so `main` would be red
  for days and agents would raise libraries by hand next to Renovate's PR. A
  release must now be taken over within 10 days (one weekly cycle plus time to
  merge): full runs fail only on older releases, upgrade branches stay strict,
  security updates come at once. The other options were no schedule (a PR that
  changes whenever a library is released, so every gate run is soon stale) and
  Renovate only for what `check-deps.sh` does not cover (back to raising pub
  and npm by hand).
- 2026-11-28: The CI image is folded into the Linux release image (#1300,
  ADR-0019), so its Node base leaves the scope; the release image's base
  `buildpack-deps:bookworm` carries no version (the Debian series is the glibc
  baseline of ADR-0019 and changes by hand).
- 2026-12-06: Security review (#1623): every GitHub Action is pinned to a
  commit with its version as a comment, not only `r0adkll/upload-google-play`;
  `tool/check_actions.py` refuses a tag or branch. Renovate raises the pins as
  before.
- 2026-12-12: The `jni` / `jni_flutter` pin (#516) is released (#1784): jni
  1.2.1 reverted the `findClass` change of 1.2.0 that broke
  path_provider_android. Only `pocketbase` stays pinned; Renovate covers
  `jni` and `jni_flutter` again.
- 2026-12-17: The images of the QEMU and Buildx steps of the release workflow
  are pinned by digest (#1832, ADR-0019); a custom regex manager raises them.

## Open points

- Whether Renovate updates `pubspec.lock` for Flutter packages correctly (it
  needs the Flutter SDK for `flutter pub`); checked in the first PR after the
  app is installed. If not, the grouped PR raises the constraints and an agent
  runs `make upgrade` on the branch.
- Whether to start CI automatically for Renovate's PRs only (a `pull_request`
  trigger limited to the bot), so its PRs come with a result.
