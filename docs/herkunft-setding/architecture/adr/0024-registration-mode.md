# ADR-0024: Registration mode set by the server operator

- **Status:** Accepted
- **Date:** 2026-11-17

## Context

Today anyone who reaches the server can create an account (PocketBase sign-up,
ADR-0016). A signed-in user may create bands without an organization, and the
server then creates a new organization with that user as its admin (ADR-0017,
`pb_hooks/bands.pb.js`; `organizations.createRule` allows every signed-in user).
An invitation only decides whether the new account also joins an existing
organization.

On a private, self-hosted server (ADR-0014) this means strangers can create any
number of accounts, organizations, songs and PDF attachments. That costs storage,
backup space and possibly money, and the operator cannot prevent it. The owner
wants **self-registration off** on the production server, while other operators
may want an open server.

## Decision

### Registration mode

The **server operator** sets the registration mode in the server environment
(`/opt/pocketbase/pocketbase.env`, like `SETDING_WEB_URL`, ADR-0014):

```
SETDING_REGISTRATION=invite_only   # or: open
```

| Mode | Who can create an account | Who can found an organization |
|---|---|---|
| `invite_only` *(default)* | Only people with a valid invitation | Only people with a **founder invitation** from the operator |
| `open` | Anyone | Any signed-in user (today's behaviour) |

- The default is **`invite_only`**: a new server is closed until the operator
  opens it deliberately.
- Changing the mode means editing the environment file and restarting PocketBase;
  `make server-install` keeps an existing value and documents the variable.
- The setting is a server concern, not an in-app role: there is **no in-app
  super-admin** that sees all organizations. The operator's full access stays the
  PocketBase superuser in the server's admin UI, as today.

### Sign-up with an invitation

- In `invite_only` mode a hook rejects `users` create requests that do not carry a
  **valid invitation token** (exists, not expired, not revoked; checked by its hash
  like `pb_hooks/invites.pb.js`). The token is sent with the sign-up request.
- Signing up and joining happen together: the app passes the token it got from the
  invitation link (deep link, pasted link, QR code) to the sign-up form, and redeems
  it right after the account exists (ADR-0005 flow, unchanged otherwise).
- Existing accounts are not affected; signing in always works.
- Server routes for invitations stay usable without an account (preview), so the
  app can show "Join *organization*?" before the sign-up form.

### Founder invitations (new organizations on a closed server)

- The operator creates a **founder invitation** on the server, e.g.
  `make server-founder-invite NAME="Music school"`. It is a one-time link in the
  same format as other invitations (`https://api.setding.app/invite/<token>`).
- Redeeming it creates the **organization** with the given name (renamable later)
  and makes the person its **admin**; with a new account, the account is created in
  the same step.
- Founder invitations are single-use, valid for 7 days, revocable by the operator
  and stored as a hash like other invitations.
- In `invite_only` mode, only redeeming a founder invitation creates organizations:
  creating a band without an organization is rejected; organization admins create
  further bands inside their organization (ADR-0017, unchanged).
- The first organization and admin of a new server come about the same way, so no
  manual record editing is needed.

### What the app shows

- A small public route (`GET /api/setding/config`) returns the registration mode.
- In `invite_only` mode the account screen offers **Sign in** and **Join with an
  invitation**; "Create account" appears only together with an invitation.
  "Create band" is offered only inside an organization the user administers.
- If the server rejects a sign-up anyway (mode changed meanwhile), the app explains
  that an invitation is needed.
- The local library ("On this device") stays usable without any account
  (issue #15).

### Email verification

A second operator setting in the same environment file decides whether new
accounts must confirm their email address:

```
SETDING_EMAIL_VERIFICATION=off   # or: required
```

| Value | Effect |
|---|---|
| `off` *(default)* | Accounts can be used right after sign-up (today's behaviour) |
| `required` | After sign-up the server sends a verification mail (PocketBase `requestVerification`); signing in and refreshing the session are rejected until the address is confirmed |

- Independent of the registration mode: it can be combined with `invite_only` and
  with `open`.
- `required` needs SMTP on the server (ADR-0016 open point). Without SMTP settings
  the server logs an error at start and keeps `off`, so nobody is locked out by a
  configuration mistake.
- A pending invitation token stays valid while the person confirms the address; the
  app redeems it after the first successful sign-in.
- Accounts that existed before the setting was turned on are not locked out: the
  operator marks them verified in the PocketBase admin UI, or they get a verification
  mail at their next sign-in.
- A session already stored on a device keeps working offline (ADR-0016); the check
  applies when the session is refreshed online.
- The app shows "Confirm your email" after sign-up and on a rejected sign-in, with a
  button to send the mail again; the public config route also returns this setting.

### Flood protection in both modes

- PocketBase's built-in **rate limits** are enabled for sign-up, sign-in and the
  invitation routes (configured by the migration or install script).
- Existing limits stay: 20 MB per PDF (ADR-0009), Cloudflare in front (ADR-0014).
- Optional email verification, see above.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| Organization admins may also issue founder invitations | Less work for the operator | Anyone who becomes an organization admin can open the server again; rejected by the owner |
| **Operator setting `open` / `invite_only`, founder invitations** (chosen) | Closed by default, no in-app super-admin, works for private and public servers | One more server setting and invitation kind |
| Status quo (open sign-up) | No work | Anyone can fill the server; costs |
| Sign-up open, only organization creation restricted | Accounts are cheap | Accounts still pile up (spam, password reset mails later); does not meet the owner's goal |
| In-app super-admin role | Manage everything in the app | Sees all organizations' data, privacy (ADR-0017); a high-value account to protect |
| Operator approves every new account | Full control | Manual work, people wait; needs a notification channel |
| Accounts created only by the operator | Simplest rule | Every new musician needs the operator |
| Setting in a database collection editable in the admin UI | Changeable without restart | Another collection and rule for a value that rarely changes |

## Consequences

- New hooks on `users` create and band create, a founder invitation type, a public
  config route, a `make` target for founder invitations, and server tests for both
  modes against a real PocketBase (ADR-0015).
- The app needs the registration mode on the account screen and the invitation
  token in the sign-up flow; new UI texts in both ARB files (ADR-0008).
- With `invite_only` as the default, a fresh installation needs a founder
  invitation before anyone can use it; `docs/operations/server.md` describes this.
- The production server switches to `invite_only` when this is implemented; existing
  accounts and organizations stay.
- Related to ADR-0023 (finer-grained roles): invitations by band leaders also work as
  sign-up tickets.

## Decision log

- 2026-11-17: Proposed with issue #209. Owner requirement: the server operator can
  turn off sign-up without an invitation to avoid floods and costs.
- 2026-11-17: Owner confirmed the draft: founder invitations are issued **by the
  server operator only** (not by organization admins), `invite_only` is the default
  for new servers, and the mode is set in `pocketbase.env` with a restart (no
  settings collection, no extra `make` target for the mode).
- 2026-11-17: Owner decision: **email verification** is an operator option in the
  same environment file (`REALCHORD_EMAIL_VERIFICATION=off|required`, default `off`,
  `required` only takes effect with SMTP).
- 2026-11-17: Accepted by the owner.
- 2026-11-17: Implemented (#213): `pb_hooks/registration.pb.js` and
  `lib/registration.js` (mode, sign-up check, verification, config route,
  console command `founder-invite`), founder invitations in `lib/invites.js`
  (fields `founder_name` and `used_by` on `invites`, migration
  `1795200000_registration.js`, which also enables the rate limits), the
  invitation preview answers without an account, `make server-founder-invite`;
  the app reads the settings (`serverConfigProvider`), signs up with the
  invitation token, shows "confirm your email" with a resend button and offers
  new organizations only on open servers. Rate limits per IP: sign-up 5,
  sign-in 20, invitation routes 30 per minute. `make backend` stays open for
  development. The test harness starts servers with `open` unless a test asks
  otherwise and turns the rate limits off.
- 2026-11-17: App renamed to **setDING** (#318): the settings are `SETDING_REGISTRATION` and `SETDING_EMAIL_VERIFICATION`, the public route is `GET /api/setding/config`.
- 2026-11-22: An **unknown registration mode** (the config route could not be
  read: offline at start, network error, unrecognised answer) no longer counts as
  open (#829). The app then offers no sign-up without an invitation and no new
  organization, shows no invite-only hint, and reads the mode again after the next
  successful sync. Before, a native app started offline offered "New organization"
  on an invite-only server and the server rejected it.
- 2026-11-29: **Rate limits checked against PocketBase 0.42.3** (#1324): every
  limit (sign-up, sign-in, invitation routes, deleting the account) is reached in a
  server test through the API, per client behind the trusted proxy header. The app
  reports HTTP 429 as its own error kind and says *Too many attempts, wait a
  minute* instead of a generic server error. The self-hosting docs name only a
  client IP header the proxy sets or overwrites, since PocketBase trusts it as it
  is; `X-Real-IP` was a spoofable suggestion.
- 2026-12-06: **Requesting an organization** (ADR-0079, accepted): on an
  invite-only server the app lets people ask the operator for a new
  organization, by a mail from the device or a request on the server. Founder
  invitations and the operator's approval stay the only way an organization
  comes about; the config route additionally returns the operator's contact
  address (`SETDING_OPERATOR_CONTACT`).

## Open points

- Limits per organization (number of songs, attachment storage) as a further cost
  guard.
- Spam protection without a captcha for `open` servers.
