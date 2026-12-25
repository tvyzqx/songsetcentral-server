# Security policy

## Supported versions

setDING is developed on `main` and released from there. Security fixes go into the
next release; older releases get no fixes.

| Version | Supported |
|---|---|
| Newest release (app and server) | Yes |
| Older releases | No, update to the newest release |

A self-hosted server is supported in the newest release of the server bundle or
Docker image; the app tells people when a newer version is available.

## Reporting a vulnerability

Please do **not** open a public issue for a vulnerability.

Report it privately through GitHub: open the repository's
[Security tab](https://github.com/setDING/setDING/security) and choose
**Report a vulnerability** (GitHub's private vulnerability reporting). Only the
maintainers see the report.

Helpful in a report:

- what is affected (the app on which platform, the web client, the server) and in
  which version,
- how to reproduce it: the steps or requests, the role of the account used (for
  example a plain member of an organization),
- what an attacker gains.

Please test only against your own installation (the server runs locally with
`make dev`, or from the self-hosting bundle), not against servers and data of other
people.

## What to expect

- An answer as soon as the maintainer can, usually within a few days.
- A fix in the next release for confirmed vulnerabilities, with a regression test;
  the release notes name the fix once it is published.
- Credit in the release notes if you want it.

This is a small open-source project without a bug bounty.
