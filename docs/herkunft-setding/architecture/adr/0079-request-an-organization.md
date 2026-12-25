# ADR-0079: Requesting a new organization on a closed server

- **Status:** Accepted
- **Date:** 2026-12-06

## Context

On a server with `SETDING_REGISTRATION=invite_only` (the default and the setting
of the production server, ADR-0024) a new organization only comes from a
**founder invitation**, which the server operator creates on the server
(`make server-founder-invite NAME="…"`). Redeeming it creates the organization
and makes the person its admin.

Somebody who uses the app and wants an own organization (a second band outside
their church, a music school that heard of the app) has no way to ask for one:
the app offers *New organization* only on open servers and says nothing about
whom to ask. The operator's address is known only to people who know the
operator.

Forces:

- The server stays closed: ADR-0024 exists so that strangers cannot fill the
  server with accounts, organizations and attachments.
- On a closed server a stranger has **no account**; only people who already
  belong to an organization do. A request "from the account" therefore covers
  only part of the people who may ask.
- There is **no in-app super-admin** (ADR-0024); the operator works with the
  PocketBase admin UI and `make` targets.
- The server's hooks send **no mail of their own** today. SMTP is an optional
  operator setting, used by PocketBase for password resets and the optional
  email verification (ADR-0016, ADR-0024).
- Mail from the device with a prepared text is an existing pattern (*Notify
  lineup*, ADR-0061).

## Decision

The app gets **Request an organization** on closed servers. It is built in two
stages; the entry in the app is the same in both, and each stage is switched on
by the operator.

### Stage 1: a mail from the device

- A new operator setting in `pocketbase.env`, `SETDING_OPERATOR_CONTACT`
  (a mail address), is returned by the public route `GET /api/setding/config`.
  Without it nothing changes. The address is readable by anybody who reaches
  the server, so `docs/operations/server.md` recommends an address made for
  this purpose (an alias), not a personal one.
- With it, the app offers *Request an organization* where it offers *New
  organization* on an open server (settings, *Organization & bands*), and, for
  people without an account, next to *Join with an invitation* on the account
  screen.
- The dialog asks for the **name of the organization** and an optional note, and
  opens the device's mail app with a prepared text to the operator's address:
  the name, the note, and the person's name. Nothing is sent to the server and
  nothing is stored.
- The operator creates the founder invitation as today and answers with the
  link. Redeeming it makes the person the admin, with their existing account or
  a new one (ADR-0024, unchanged).

### Stage 2: a request on the server

Used when the server can send mail (SMTP enabled) and the operator sets
`SETDING_ORG_REQUESTS=on`; otherwise the app stays at stage 1.

- **Request:** `POST /api/setding/organization-requests` with the organization's
  name and an optional note. A signed-in person asks as their account; a person
  without an account also gives their name and mail address.
  The request is stored in a new collection `org_requests` (name, note, user or
  name and mail address, status `pending` / `approved` / `declined`, the reason
  of a decline, timestamps)
  that no API rule opens: only the routes below and the superuser reach it.
- **Notification:** the server mails the operator (`SETDING_OPERATOR_CONTACT`)
  the request with a link to **approve** and one to **decline**. The links carry
  a single-use token stored as a hash; they open a small confirmation page, and
  only its button changes anything, so mail scanners that follow links decide
  nothing. The operator can also set the status in the PocketBase admin UI.
  Whoever has the links decides without signing in, so the mail asks not to
  forward it, and after every decision (links or admin UI) the operator gets a
  mail naming the request and the outcome, so a decision by somebody else is
  noticed at once (#1706).
- **Approval:**
  - For a request of an **account**, the server creates the organization with
    the requested name and the account as its **admin**, with the code path of a
    redeemed founder invitation. It appears in the app at the next sync; a mail
    tells the person.
  - For a request **without an account**, the server creates a founder
    invitation with the requested name and mails the link to the person.
    Redeeming it creates the account and the organization (ADR-0024).
- **Decline:** the confirmation page of the decline link has a text field for
  an optional **reason**. The person gets a mail that the request was declined,
  with the reason as the operator wrote it. The reason is stored with the
  request (`org_requests.reason`) and deleted with it; in the PocketBase admin
  UI the operator fills in the same field.
- The operator **cannot change the requested name** when approving. A name that
  does not fit is declined with a reason; the organization's admin can rename
  the organization later (ADR-0017).
- **In the app:** a signed-in person sees their pending request (name, date) and
  can withdraw it; the outcome arrives by mail and, for accounts, with the sync.
- **Flood protection:** one pending request per account or mail address; a rate
  limit per IP on the route like the invitation routes; at most 20 pending
  requests on the server, further ones are refused with a clear message; a
  pending request expires after 7 days (#1706). Decided and expired requests are
  deleted after 30 days, so the mail address of a person without an account is
  not kept longer.
- The mails are written in the requester's language (the app sends its locale)
  and in English for the operator.

### What does not change

- Founder invitations stay the only way an organization comes about on a closed
  server, and only the operator issues or approves them. Organization admins
  cannot approve requests.
- No in-app operator role. An open server (`open`) keeps *New organization* and
  shows no request.
- The permission matrix of ADR-0023 is untouched: the request is not a right
  inside an organization.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Stage 1, then stage 2** (chosen) | Help at once without new attack surface; one click for the operator later; the app's entry stays the same | Two settings, two code paths in the app |
| Stage 1 only | Smallest change, nothing stored, no SMTP | The operator still runs a command and writes a mail per request; nothing is "automatic" |
| Stage 2 only | One flow | Needs SMTP on every server that wants the feature; nothing for servers without it |
| Requests only from signed-in accounts | No public write route, the requester is known | Excludes exactly the people who are new to the server |
| Approve in the app by an operator account | Comfortable | An in-app super-admin, rejected in ADR-0024 |
| Create the organization at once, locked until approved | The person can prepare songs | Storage is used before the operator agreed; a new state for every rule |
| Notify the operator by push or a messenger webhook | Faster than mail | Another dependency and secret on the server; mail is enough for rare requests |
| Status quo | No work | People do not know whom to ask |

## Consequences

- Stage 1: one setting, one more field in the config route, a dialog in the app,
  UI texts in all ARB files, the website page on organizations with a
  screenshot.
- Stage 2: a collection with a migration, three routes (request, withdraw,
  decide), the first mails sent by the hooks (templates in six languages for the
  requester), a confirmation page served by the server, a purge job, and server
  tests through the API for every refusal (not signed in where required, second
  request, limit reached, used or wrong token, closed by default).
- A public write route on a closed server is new; the limits above bound what it
  can store (20 short records).
- `docs/operations/server.md` describes both settings; `make server-install`
  keeps existing values.
- ADR-0024 gets a decision log entry when this ADR is accepted.

## Decision log

- 2026-12-06: Proposed with issue #1595. Owner idea: somebody who wants an own
  organization on the closed production server can ask its operator from the
  app, the operator gets a mail and confirms, and the asking account becomes the
  organization's admin.
- 2026-12-06: Owner decision: in stage 2 **people without an account may ask
  too**, with the limits of *Flood protection* (one pending request per mail
  address, rate limit per IP, at most 20 pending requests, expiry after 30
  days). Requests from accounts only were rejected because they exclude the
  people who are new to the server.
- 2026-12-06: Owner decision: **both stages are built**, stage 1 first. Stage 1
  alone was rejected: the operator would still run a command and write a mail
  for every request.
- 2026-12-06: Owner decision: the operator's address
  (`SETDING_OPERATOR_CONTACT`) **is public** in the config route, so people
  without an account can ask in stage 1 too. Returning it only to signed-in
  people was rejected for that reason. The same address receives the server's
  notifications of stage 2, as drafted; operators should use an address made
  for this purpose, since anybody who reaches the server can read it.
- 2026-12-06: Owner decisions: the operator **does not change the name** when
  approving, and **can give a reason when declining**, which the person reads
  in the mail.
- 2026-12-06: Owner answer: the production server **has SMTP set up**, so
  stage 2 can be switched on there once it is implemented.
- 2026-12-06: Accepted by the owner. Implementation: stage 1 server #1598 and
  app #1599, stage 2 server #1600 and app #1601.
- 2026-12-06: Stage 1 on the server implemented (#1598): the config route
  returns `operatorContact` when `SETDING_OPERATOR_CONTACT` is a plain mail
  address and the server is invite-only, and leaves the key out otherwise. An
  open server does not publish the address, since nobody needs it there. A
  value that is not a plain address (a display name, several recipients,
  `?` parameters) is ignored and logged at start, because the app builds a
  `mailto:` link from it.
- 2026-12-06: Stage 1 in the app implemented (#1599): *Request an organization*
  in the settings (*Organization & bands*) and on the sign-in screen, offered
  only on an invite-only server with an operator contact, not with an unknown
  registration mode. The dialog asks for the name and a note and opens a
  `mailto:` link; the mail names the organization, the note and, when signed
  in, the person (first and last name). When the device opens no mail app, the
  text is copied and the address shown in a message. Website page
  *Organizations and bands* with a screenshot of the dialog.
- 2026-12-06: Stage 2 on the server implemented (#1600): collection
  `org_requests` without API rules, the routes
  `POST /api/setding/organization-requests`, `GET` and `DELETE …/mine`, the
  decision page `/organization-request/{token}` (`GET` asks, `POST` decides)
  and `organizationRequests: true` in the config route while requests are
  taken. Details settled while implementing:
  - A second request of a **person without an account** for the same mail
    address is answered like a new one (HTTP 204) but neither stored nor
    mailed, so nobody learns whether an address has an open request. An
    account gets HTTP 409 `pending_exists`; a full server answers 409
    `requests_full`.
  - When the mail to the operator cannot be sent, the request is refused
    (HTTP 503) and **not stored**, since nobody would decide it.
  - When the founder invitation cannot be mailed, the invitation is deleted
    and the request **stays open**; the page tells the operator. A failed
    mail to an account does not undo the approval: the organization arrives
    with the sync, and the page says that the mail failed.
  - A pending request that expires gets the status `expired`, so the 30
    days until its deletion count from then.
  - The operator decides in the admin UI by setting `status` of a pending
    request; any other change of the status is refused.
  - Name, requester name and mail address are reduced to one line, so they
    add no header to a mail; the decision token is kept out of the request
    log like invitation tokens (#1200).
  - Rate limits per client: 10 per minute on the API routes, 30 per minute on
    the decision page.
- 2026-12-06: Stage 2 in the app implemented (#1601): where the config route
  says `organizationRequests`, *Request an organization* sends the request
  to the server (with the app's language for the mails) instead of opening
  a mail; a person without an account also enters their name and mail
  address. A refusal of the server (already an open request, too many on the
  server, rate limit, mail to the operator failed) is explained in the
  dialog, which keeps what was entered. *Organization & bands* shows the
  account's open request with the date instead of the entry to ask, and
  *Withdraw* deletes it after a confirmation. The request is read from the
  server when the settings open and is not stored on the device. Website
  page updated with a screenshot of the open request.
- 2026-12-10: Decision links hardened (#1706). The links are a key: whoever
  has them decides without signing in. Owner decision: keep them, since a
  login on the page adds little where the operator's mailbox can reset the
  superuser password anyway, and deciding only in the admin UI is too
  technical for self-hosters. Instead: the operator's mail says not to
  forward it; every decision (links or admin UI) mails the operator the
  request and the outcome, with a hint to check the organizations if it was
  not their own (a failed mail is logged, the decision stands); a pending
  request and its links are open for **7 days** instead of 30, checked when
  the page opens and when it decides, not only by the daily sweep. Decided
  and expired requests are still deleted 30 days after the decision.

## Open points

- None.
