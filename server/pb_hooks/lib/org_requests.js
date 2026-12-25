// Requests for a new organization on an invite-only server (ADR-0079,
// stage 2). A person asks with the organization's name; the operator gets a
// mail with a link to approve and one to decline, each opening a page whose
// button decides. Approving creates the organization with the asking
// account as its admin, or mails a founder invitation (ADR-0024) to a
// person without an account; declining mails the operator's reason.
//
// The collection `org_requests` has no API rules: only these routes and
// the superuser reach it.

const COLLECTION = "org_requests";

/// Pending requests the server keeps at most; further ones are refused.
const MAX_PENDING = 20;

/// A pending request, and with it the links of the operator's mail,
/// expires after this many days (issue #1706).
const PENDING_DAYS = 7;

/// Decided and expired requests are deleted this many days after the
/// decision.
const KEEP_DAYS = 30;

const TOKEN_LENGTH = 32;

function registration() {
  return require(`${__hooks}/lib/registration.js`);
}

function invites() {
  return require(`${__hooks}/lib/invites.js`);
}

/// Whether the operator asked for requests (SSC_ORG_REQUESTS=on).
function requested() {
  return ($os.getenv("SSC_ORG_REQUESTS") || "").trim().toLowerCase() === "on";
}

/// Whether the server takes requests: asked for, invite-only, with an
/// operator contact to notify and SMTP to send mail. Otherwise the app
/// stays at the mail from the device (stage 1).
function enabled(app) {
  return requested() && !!registration().operatorContact() && app.settings().smtp.enabled;
}

function requireEnabled(app) {
  if (!enabled(app)) throw new NotFoundError("This server takes no requests for organizations.");
}

function invalid(field, code, message) {
  const data = {};
  data[field] = new ValidationError(code, message);
  return new BadRequestError(message, data);
}

/// [value] as one trimmed line of at most [max] characters. Line breaks
/// and control characters become spaces, so a value never adds a header to
/// a mail or a line to its text.
function oneLine(value, max) {
  return String(value === undefined || value === null ? "" : value)
    .replace(/[\u0000-\u001f\u007f  ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .substring(0, max);
}

/// [value] as text of at most [max] characters that keeps its line breaks.
function lines(value, max) {
  return String(value === undefined || value === null ? "" : value)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ")
    .trim()
    .substring(0, max);
}

function pendingOf(app, field, value) {
  const filter = {};
  filter[field] = value;
  filter.status = "pending";
  // One older than [PENDING_DAYS] is over, before the sweep marks it.
  const found = app.findAllRecords(COLLECTION, $dbx.hashExp(filter)).filter(isOpen);
  return found.length > 0 ? found[0] : null;
}

function pendingCount(app) {
  return app.countRecords(COLLECTION, $dbx.hashExp({ status: "pending" }));
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/// Sends a plain mail with an HTML copy in which [links] can be clicked:
/// the URLs the server itself wrote into [text]. Nothing else becomes a
/// link, so a URL in what a person wrote (the organization's name, the
/// note, the operator's reason) stays text and cannot pose as one of the
/// server's links (issue #1620).
function send(app, to, subject, text, links) {
  const meta = app.settings().meta;
  const html = text
    .split("\n\n")
    .map((p) => {
      let part = escapeHtml(p).replace(/\n/g, "<br>");
      for (const link of links || []) {
        const url = escapeHtml(link);
        // A paragraph of its own or a line of its own, as the server
        // writes its links; never a part of a longer text.
        part = part
          .split("<br>")
          .map((line) => (line === url ? `<a href="${url}">${url}</a>` : line))
          .join("<br>");
      }
      return "<p>" + part + "</p>";
    })
    .join("\n");
  app.newMailClient().send(
    new MailerMessage({
      from: { address: meta.senderAddress, name: meta.senderName },
      to: [{ address: to }],
      subject: subject,
      text: text,
      html: html,
    }),
  );
}

/// Who asks: the account's name and address, or what a person without an
/// account gave.
function requester(app, request) {
  const userId = request.getString("user");
  if (userId) {
    const user = app.findRecordById("users", userId);
    const full = [user.getString("first_name"), user.getString("last_name")]
      .filter((part) => part)
      .join(" ");
    return { name: full || user.getString("name"), email: user.email(), account: true };
  }
  return {
    name: request.getString("requester_name"),
    email: request.getString("email"),
    account: false,
  };
}

function decisionUrl(app, token, decision) {
  return `${invites().baseUrl(app)}/organization-request/${token}?decision=${decision}`;
}

function notifyOperator(app, request, token) {
  const who = requester(app, request);
  const note = request.getString("note");
  const approveUrl = decisionUrl(app, token, "approve");
  const declineUrl = decisionUrl(app, token, "decline");
  const text = [
    `Somebody asks for a new organization on your SongSetCentral server (${invites().baseUrl(app)}).`,
    [
      `Organization: ${request.getString("name")}`,
      `Requested by: ${who.name} <${who.email}>` +
        (who.account ? " (has an account)" : " (no account yet)"),
    ].join("\n"),
    note ? `Note:\n${note}` : "",
    `Approve:\n${approveUrl}`,
    `Decline:\n${declineUrl}`,
    "Each link opens a page where you confirm. Nothing happens before that. " +
      `Without a decision the request expires after ${PENDING_DAYS} days.`,
    "Whoever has these links can decide, without signing in: do not forward this mail. " +
      "You get a mail about every decision.",
  ].filter((part) => part).join("\n\n");
  send(
    app,
    registration().operatorContact(),
    `SongSetCentral: request for the organization “${request.getString("name")}”`,
    text,
    [approveUrl, declineUrl],
  );
}

function publicView(request) {
  return {
    id: request.id,
    name: request.getString("name"),
    note: request.getString("note"),
    requestedAt: request.getDateTime("requested_at").string(),
  };
}

/// POST /api/ssc/organization-requests: an account asks as itself, a
/// person without an account gives a name and a mail address.
function create(e) {
  requireEnabled(e.app);
  const body = e.requestInfo().body || {};
  const name = oneLine(body.name, 200);
  if (!name) throw invalid("name", "required", "The organization needs a name.");
  const note = lines(body.note, 500);
  const locale = require(`${__hooks}/lib/org_request_texts.js`).language(body.locale);

  const auth = e.auth;
  if (auth && auth.collection().name !== "users") {
    throw new ForbiddenError("Only users ask for organizations.");
  }
  let requesterName = "";
  let email = "";
  if (!auth) {
    requesterName = oneLine(body.requesterName, 200);
    if (!requesterName) throw invalid("requesterName", "required", "Your name is needed.");
    email = String(body.email || "").trim().toLowerCase();
    if (!registration().isMailAddress(email)) {
      throw invalid("email", "invalid", "A mail address is needed.");
    }
  }

  const token = $security.randomString(TOKEN_LENGTH);
  let request = null;
  let refusal = "";
  e.app.runInTransaction((txApp) => {
    if (auth ? pendingOf(txApp, "user", auth.id) : pendingOf(txApp, "email", email)) {
      refusal = "pending_exists";
      return;
    }
    if (pendingCount(txApp) >= MAX_PENDING) {
      refusal = "requests_full";
      return;
    }
    request = new Record(txApp.findCollectionByNameOrId(COLLECTION));
    request.set("name", name);
    request.set("note", note);
    request.set("locale", locale);
    if (auth) request.set("user", auth.id);
    request.set("requester_name", requesterName);
    request.set("email", email);
    request.set("status", "pending");
    request.set("token_hash", $security.sha256(token));
    request.set("requested_at", new DateTime());
    txApp.save(request);
  });

  if (refusal === "requests_full") {
    throw new ApiError(409, "This server has too many open requests. Try again later.", {
      name: new ValidationError("requests_full", "Too many open requests on this server."),
    });
  }
  if (refusal === "pending_exists") {
    // A person without an account learns nothing about a mail address:
    // the answer is the same as for a new request.
    if (!auth) return e.noContent(204);
    throw new ApiError(409, "You already have an open request.", {
      name: new ValidationError("pending_exists", "You already have an open request."),
    });
  }

  try {
    notifyOperator(e.app, request, token);
  } catch (err) {
    // The operator would never see it: not stored.
    e.app.delete(request);
    e.app.logger().error("Organization request: mail to the operator failed", "error", String(err));
    throw new ApiError(503, "The request could not be sent. Try again later.", {
      name: new ValidationError("mail_failed", "The request could not be sent."),
    });
  }
  return auth ? e.json(200, { request: publicView(request) }) : e.noContent(204);
}

/// GET /api/ssc/organization-requests/mine: the account's pending
/// request, or null. Works while requests are off too, so a request made
/// before can still be seen and withdrawn.
function mine(e) {
  const request = pendingOf(e.app, "user", e.auth.id);
  return e.json(200, { request: request ? publicView(request) : null });
}

/// DELETE /api/ssc/organization-requests/mine: withdraws it.
function withdraw(e) {
  const request = pendingOf(e.app, "user", e.auth.id);
  if (request) e.app.delete(request);
  return e.noContent(204);
}

function findByToken(app, token) {
  if (!/^[A-Za-z0-9]{16,64}$/.test(token || "")) return null;
  try {
    return app.findFirstRecordByData(COLLECTION, "token_hash", $security.sha256(token));
  } catch (_) {
    return null;
  }
}

/// Whether [request] can still be decided: pending and younger than
/// [PENDING_DAYS], also before the daily sweep marks it expired.
function isOpen(request) {
  if (request.getString("status") !== "pending") return false;
  const asked = new Date(request.getDateTime("requested_at").string().replace(" ", "T"));
  return Date.now() - asked.getTime() < PENDING_DAYS * 24 * 60 * 60 * 1000;
}

function notPending() {
  return new ApiError(410, "The request is not open any more.", {
    status: new ValidationError("not_pending", "The request is not open any more."),
  });
}

/// Marks a pending request decided, in a transaction, so two decisions
/// never both take effect. [inTransaction] runs with the fresh record
/// before it is saved.
function markDecided(app, id, status, reason, inTransaction) {
  let fresh = null;
  app.runInTransaction((txApp) => {
    fresh = txApp.findRecordById(COLLECTION, id);
    if (!isOpen(fresh)) throw notPending();
    if (inTransaction) inTransaction(txApp, fresh);
    fresh.set("status", status);
    fresh.set("reason", reason);
    fresh.set("decided_at", new DateTime());
    txApp.save(fresh);
  });
  return fresh;
}

function reopen(app, id) {
  const request = app.findRecordById(COLLECTION, id);
  request.set("status", "pending");
  request.set("decided_at", "");
  app.save(request);
}

/// Tells the operator that the request was decided, so a decision with
/// links that reached somebody else is noticed (issue #1706). A failed
/// mail is only logged: the decision stands.
function notifyOperatorOfDecision(app, request, outcome) {
  const who = requester(app, request);
  const name = request.getString("name");
  const reason = request.getString("reason");
  const text = [
    `The request for the organization “${name}” on your SongSetCentral server ` +
      `(${invites().baseUrl(app)}) was ${outcome}.`,
    `Requested by: ${who.name} <${who.email}>`,
    reason ? `Reason:\n${reason}` : "",
    "If you did not decide this yourself, somebody else has the links of the mail " +
      "about the request. Check the organizations of the server in the admin UI.",
  ].filter((part) => part).join("\n\n");
  try {
    send(app, registration().operatorContact(), `SongSetCentral: request for “${name}” ${outcome}`, text);
  } catch (err) {
    app.logger().error("Organization request: mail to the operator failed", "error", String(err));
  }
}

/// Approves the pending request [id]: creates the organization with the
/// asking account as its admin (pb_hooks/organizations.pb.js, as a
/// redeemed founder invitation does), or mails a founder invitation to a
/// person without an account. Returns what happened for the operator.
function approve(app, id) {
  const texts = require(`${__hooks}/lib/org_request_texts.js`);
  const request = markDecided(app, id, "approved", "", (txApp, fresh) => {
    const userId = fresh.getString("user");
    if (!userId) return;
    const org = new Record(txApp.findCollectionByNameOrId("organizations"));
    org.set("name", fresh.getString("name"));
    org.set("updated_by", userId);
    txApp.save(org);
  });
  const who = requester(app, request);
  const name = request.getString("name");
  const t = texts.texts(request.getString("locale"));
  if (who.account) {
    let mailed = true;
    try {
      send(app, who.email, t.approvedSubject(name), t.approvedAccount(name));
    } catch (err) {
      // The organization exists and arrives with the sync.
      mailed = false;
      app.logger().error("Organization request: mail to the requester failed", "error", String(err));
    }
    notifyOperatorOfDecision(app, request, "approved");
    return { name: name, requester: who, mailed: mailed };
  }
  // Without the mail the person never gets the link: nothing is decided.
  let invite = null;
  try {
    invite = invites().createFounder(app, name, invites().baseUrl(app));
    send(
      app,
      who.email,
      t.approvedSubject(name),
      t.approvedGuest(name, invite.url, invites().VALID_DAYS),
      [invite.url],
    );
  } catch (err) {
    if (invite) app.delete(app.findRecordById("invites", invite.id));
    reopen(app, id);
    app.logger().error("Organization request: founder invitation not sent", "error", String(err));
    throw new ApiError(503, "The invitation could not be mailed. The request is still open.", {
      status: new ValidationError("mail_failed", "The invitation could not be mailed."),
    });
  }
  notifyOperatorOfDecision(app, request, "approved");
  return { name: name, requester: who, mailed: true };
}

/// Declines the pending request [id] and mails the person the [reason] as
/// the operator wrote it.
function decline(app, id, reason) {
  const texts = require(`${__hooks}/lib/org_request_texts.js`);
  reason = lines(reason, 500);
  const request = markDecided(app, id, "declined", reason);
  const who = requester(app, request);
  const name = request.getString("name");
  const t = texts.texts(request.getString("locale"));
  let mailed = true;
  try {
    send(
      app,
      who.email,
      t.declinedSubject(name),
      t.declined(name) + (reason ? `\n\n${t.reason}\n${reason}` : ""),
    );
  } catch (err) {
    mailed = false;
    app.logger().error("Organization request: mail to the requester failed", "error", String(err));
  }
  notifyOperatorOfDecision(app, request, "declined");
  return { name: name, requester: who, mailed: mailed };
}

function page(e, status, title, body) {
  // Only the inline style and a form that posts to this page.
  require(`${__hooks}/lib/web.js`).securityHeaders(
    e.response.header(),
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; " +
      "form-action 'self'; frame-ancestors 'none'",
  );
  e.response.header().set("Cache-Control", "no-store");
  return e.html(
    status,
    `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<meta name="robots" content="noindex">` +
      `<title>${escapeHtml(title)}</title><style>` +
      `body{font-family:system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5}` +
      `button{padding:.75rem 1.25rem;background:#3f51b5;color:#fff;border:0;border-radius:.5rem;font:inherit;cursor:pointer}` +
      `button.decline{background:#b3261e}` +
      `textarea{width:100%;box-sizing:border-box;font:inherit;padding:.5rem}` +
      `dt{color:#555}dd{margin:0 0 .75rem;white-space:pre-wrap}.hint{color:#555}` +
      `</style></head><body><h1>${escapeHtml(title)}</h1>${body}</body></html>`,
  );
}

function details(app, request) {
  const who = requester(app, request);
  const note = request.getString("note");
  return (
    `<dl><dt>Organization</dt><dd>${escapeHtml(request.getString("name"))}</dd>` +
    `<dt>Requested by</dt><dd>${escapeHtml(who.name)} &lt;${escapeHtml(who.email)}&gt; ` +
    `(${who.account ? "has an account" : "no account yet"})</dd>` +
    (note ? `<dt>Note</dt><dd>${escapeHtml(note)}</dd>` : "") +
    `</dl>`
  );
}

const GONE_TITLE = "Request not open";
const GONE_BODY =
  "<p>This request does not exist, was withdrawn, has expired or is already decided.</p>";

/// GET /organization-request/{token}: the page that asks the operator to
/// confirm. It changes nothing, so a mail scanner that follows the link
/// decides nothing.
function decisionPage(e) {
  const token = e.request.pathValue("token");
  const request = findByToken(e.app, token);
  if (!request || !isOpen(request)) {
    return page(e, 410, GONE_TITLE, GONE_BODY);
  }
  const declining = e.request.url.query().get("decision") === "decline";
  const other = `/organization-request/${token}?decision=${declining ? "approve" : "decline"}`;
  const who = requester(e.app, request);
  const form = declining
    ? `<form method="post"><input type="hidden" name="decision" value="decline">` +
      `<p><label for="reason">Reason (optional, the person reads it in the mail)</label><br>` +
      `<textarea id="reason" name="reason" rows="4" maxlength="500"></textarea></p>` +
      `<p><button class="decline" type="submit">Decline the request</button></p></form>`
    : `<form method="post"><input type="hidden" name="decision" value="approve">` +
      `<p class="hint">${
        who.account
          ? "The organization is created with this account as its admin."
          : "The person gets a founder invitation by mail and becomes the admin when it is redeemed."
      }</p>` +
      `<p><button type="submit">Approve the request</button></p></form>`;
  return page(
    e,
    200,
    declining ? "Decline the request?" : "Approve the request?",
    details(e.app, request) +
      form +
      `<p><a href="${escapeHtml(other)}">${declining ? "Approve instead" : "Decline instead"}</a></p>`,
  );
}

/// POST /organization-request/{token}: the button of the page.
function decide(e) {
  const request = findByToken(e.app, e.request.pathValue("token"));
  if (!request || !isOpen(request)) {
    return page(e, 410, GONE_TITLE, GONE_BODY);
  }
  const decision = e.request.formValue("decision");
  if (decision !== "approve" && decision !== "decline") {
    return page(e, 400, "Unknown decision", "<p>Open the link from the mail again.</p>");
  }
  let result;
  try {
    result = decision === "approve"
      ? approve(e.app, request.id)
      : decline(e.app, request.id, e.request.formValue("reason"));
  } catch (err) {
    if (err && err.status === 410) return page(e, 410, GONE_TITLE, GONE_BODY);
    if (err && err.status === 503) {
      return page(
        e,
        503,
        "Mail not sent",
        "<p>The invitation could not be mailed, so the request is still open. " +
          "Check the mail settings of the server and try again.</p>",
      );
    }
    throw err;
  }
  const who = `${escapeHtml(result.requester.name)} &lt;${escapeHtml(result.requester.email)}&gt;`;
  const mail = result.mailed
    ? `A mail tells ${who}.`
    : `The mail to ${who} could not be sent; tell them yourself.`;
  if (decision === "decline") {
    return page(e, 200, "Request declined", `<p>The request for ${escapeHtml(result.name)} is declined. ${mail}</p>`);
  }
  return page(
    e,
    200,
    "Request approved",
    result.requester.account
      ? `<p>The organization ${escapeHtml(result.name)} exists, with ${who} as its admin. ${mail}</p>`
      : `<p>${who} got a founder invitation for ${escapeHtml(result.name)} by mail, ` +
        `valid for ${invites().VALID_DAYS} days.</p>`,
  );
}

/// The operator decides in the admin UI by setting `status` of a pending
/// request to "approved" or "declined" (with `reason`): the same happens as
/// with the links of the mail. Any other change of the status is refused.
function decideInAdminUi(e) {
  const from = e.record.original().getString("status");
  const to = e.record.getString("status");
  if (from === to) return e.next();
  if (!isOpen(e.record.original()) || (to !== "approved" && to !== "declined")) {
    throw invalid("status", "invalid_change", "Only an open request can be approved or declined.");
  }
  if (to === "approved") approve(e.app, e.record.id);
  else decline(e.app, e.record.id, e.record.getString("reason"));
  return e.json(200, e.app.findRecordById(COLLECTION, e.record.id));
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().replace("T", " ");
}

/// Expires pending requests older than [PENDING_DAYS] and deletes decided
/// and expired ones [KEEP_DAYS] after the decision, so the mail address of
/// a person without an account is not kept longer (daily cron).
function sweep(app) {
  const old = app.findRecordsByFilter(
    COLLECTION,
    "status = 'pending' && requested_at < {:limit}",
    "",
    0,
    0,
    { limit: daysAgo(PENDING_DAYS) },
  );
  const limit = daysAgo(KEEP_DAYS);
  for (const request of old) {
    request.set("status", "expired");
    request.set("decided_at", new DateTime());
    app.save(request);
  }
  const done = app.findRecordsByFilter(
    COLLECTION,
    "status != 'pending' && decided_at < {:limit}",
    "",
    0,
    0,
    { limit: limit },
  );
  for (const request of done) app.delete(request);
  return { expired: old.length, deleted: done.length };
}

module.exports = {
  MAX_PENDING,
  PENDING_DAYS,
  KEEP_DAYS,
  requested,
  enabled,
  create,
  mine,
  withdraw,
  decisionPage,
  decide,
  decideInAdminUi,
  sweep,
};
