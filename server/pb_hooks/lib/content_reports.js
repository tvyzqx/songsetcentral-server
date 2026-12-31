/// <reference path="../../pb_data/types.d.ts" />

// "Report content": somebody who sees a song, a recording or a post says that
// it infringes rights or should not be there. It goes to whoever runs the
// server, not to the group. At /operator they block it, bring it back, delete
// it for good or close the report.
//
// Blocking puts the content into the trash of its group, so it disappears from
// all devices; as long as it is blocked nobody of the group can bring it back.
// Like everything in the trash it is deleted for good after 30 days.

const COLLECTIONS = ["songs", "posts", "song_media"];
const REASONS = ["copyright", "personal", "illegal", "other"];
const PER_DAY = 20;
/// Closed reports are kept this long, to show what was done.
const KEEP_DAYS = 3 * 365;

function lib(name) {
  return require(`${__hooks}/lib/${name}.js`);
}

function invalid(field, code, message) {
  return new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

function find(app, collection, id) {
  try {
    return app.findRecordById(collection, String(id || ""));
  } catch (_) {
    return null;
  }
}

function of(app, record, filter) {
  return app.findRecordsByFilter(
    "content_reports",
    `collection = {:collection} && record = {:record}${filter ? ` && (${filter})` : ""}`,
    "", 0, 0, { collection: record.collection().name, record: record.id },
  );
}

/// Whether the operator has blocked [record].
function blocked(app, record) {
  if (!COLLECTIONS.includes(record.collection().name)) return false;
  try {
    return of(app, record, `status = "blocked"`).length > 0;
  } catch (_) {
    return false; // Older schema (tests).
  }
}

function organizationOf(app, record) {
  const field = record.collection().fields.getByName("organization");
  if (field) return record.getString("organization");
  const band = find(app, "bands", record.getString("band"));
  return band ? band.getString("organization") : "";
}

/// POST /api/ssc/content-reports: {collection, record, reason, comment}.
/// Only what the person can see; anything else looks as if it was not there.
function report(e) {
  const app = e.app;
  const body = e.requestInfo().body || {};
  const collection = String(body.collection || "");
  if (!COLLECTIONS.includes(collection)) throw invalid("collection", "invalid_collection", "Not a song, recording or post.");
  if (!REASONS.includes(body.reason)) throw invalid("reason", "invalid_reason", "Unknown reason.");
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (!comment) throw invalid("comment", "validation_required", "Say what is wrong.");
  if (comment.length > 2000) throw invalid("comment", "too_long", "At most 2000 characters.");
  const record = find(app, collection, body.record);
  if (!record || record.getBool("deleted") ||
    !app.canAccessRecord(record, e.requestInfo(), record.collection().viewRule)) {
    throw new NotFoundError("There is no such content.");
  }
  const organization = organizationOf(app, record);
  if (find(app, "organizations", organization).getBool("personal")) {
    throw invalid("record", "own_library", "This is in your own library.");
  }
  const before = of(app, record, `reporter = "${e.auth.id}" && status = "open"`)[0];
  if (before) return e.json(200, { id: before.id });
  const day = new DateTime().addDate(0, 0, -1).string();
  const today = app.countRecords("content_reports", $dbx.exp(
    "reporter = {:user} AND created > {:day}", { user: e.auth.id, day }));
  if (today >= PER_DAY) throw new ApiError(429, "Too many reports today.");

  const entry = new Record(app.findCollectionByNameOrId("content_reports"));
  entry.set("collection", collection);
  entry.set("record", record.id);
  entry.set("organization", organization);
  entry.set("band", record.collection().fields.getByName("band") ? record.getString("band") : "");
  entry.set("title", lib("audit").title(app, record));
  entry.set("reporter", e.auth.id);
  entry.set("reason", body.reason);
  entry.set("comment", comment);
  entry.set("status", "open");
  app.save(entry);
  notify(app);
  return e.json(200, { id: entry.id });
}

/// Who gets a mail about a new report: the contact the operator named, else
/// everybody with access to the administration.
function recipients(app) {
  const reg = lib("registration");
  const contact = reg.operatorContactSetting();
  if (reg.isMailAddress(contact)) return [contact];
  return app.findAllRecords("_superusers").map((r) => r.email())
    .filter((mail) => mail && mail.indexOf("__pbinstaller") < 0);
}

/// A mail without title or names; everything is at /operator. When it cannot
/// be sent, the report is there all the same.
function notify(app) {
  if (!app.settings().smtp.enabled) return;
  const meta = app.settings().meta;
  const page = `${lib("invites").baseUrl(app)}/operator#reports`;
  const text =
    `Auf deiner SongSetCentral-Zentrale wurde ein Inhalt gemeldet. Sieh ihn dir bald an: ${page}\n\n` +
    `Content was reported on your SongSetCentral server. Please look at it soon: ${page}`;
  try {
    for (const address of recipients(app)) {
      app.newMailClient().send(new MailerMessage({
        from: { address: meta.senderAddress, name: meta.senderName },
        to: [{ address }],
        subject: "Neue Meldung · New report – SongSetCentral",
        text,
        html: text.split("\n\n").map((p) => `<p>${lib("invites").escapeHtml(p)}</p>`).join(""),
      }));
    }
  } catch (_) {
    app.logger().error("The mail about a new report could not be sent");
  }
}

function open(app) {
  return app.countRecords("content_reports", $dbx.exp("status IN ('open', 'blocked')"));
}

/// GET /api/ssc/operator/reports: the open ones first, then the latest.
function list(e) {
  const app = e.app;
  const name = (collection, id, field) => {
    const r = id ? find(app, collection, id) : null;
    return r ? r.getString(field) : "";
  };
  const all = app.findRecordsByFilter("content_reports", "id != ''", "-created", 200, 0);
  const order = ["open", "blocked"];
  const rank = (r) => (order.includes(r.getString("status")) ? order.indexOf(r.getString("status")) : 2);
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, {
    reports: all.slice().sort((a, b) => rank(a) - rank(b)).map((r) => {
      const target = find(app, r.getString("collection"), r.getString("record"));
      const reporter = r.getString("reporter") ? find(app, "users", r.getString("reporter")) : null;
      return {
        id: r.id,
        created: r.getString("created"),
        collection: r.getString("collection"),
        title: r.getString("title"),
        organization: name("organizations", r.getString("organization"), "name"),
        band: name("bands", r.getString("band"), "name"),
        reason: r.getString("reason"),
        comment: r.getString("comment"),
        reporter: reporter ? { name: reporter.getString("name"), email: reporter.email() } : null,
        status: r.getString("status"),
        note: r.getString("note"),
        decided: r.getString("decided_at"),
        content: !target || target.getBool("purged") ? "gone" : target.getBool("deleted") ? "trash" : "there",
      };
    }),
  });
}

const DECISIONS = { block: "blocked", restore: "restored", delete: "deleted", close: "closed" };

/// POST /api/ssc/operator/report: {id, decision, note}. Counts for every report
/// about the same content that is not finished.
function decide(e, body) {
  const app = e.app;
  const entry = find(app, "content_reports", body.id);
  if (!entry) throw new NotFoundError("Unknown report.");
  if (!Object.prototype.hasOwnProperty.call(DECISIONS, body.decision)) {
    throw invalid("decision", "invalid_decision", "Not block, restore, delete or close.");
  }
  const note = typeof body.note === "string" ? body.note.trim().substring(0, 2000) : "";
  app.runInTransaction((txApp) => {
    const record = find(txApp, entry.getString("collection"), entry.getString("record"));
    const there = record && !record.getBool("purged");
    const same = record ? of(txApp, record, `status = "open" || status = "blocked"`) : [entry];
    const locked = same.some((r) => r.getString("status") === "blocked");
    const save = () => {
      if (record.collection().fields.getByName("updated_by")) record.set("updated_by", "");
      lib("audit").during({ app: txApp, auth: e.auth, record }, () => txApp.save(record));
    };
    let hidden = same.some((r) => r.getBool("hidden"));
    if (!same.some((r) => r.id === entry.id)) throw invalid("id", "finished", "This report is finished.");
    if (body.decision === "close" && locked) throw invalid("decision", "still_blocked", "Restore or delete it first.");
    if (body.decision === "restore" && !locked) throw invalid("decision", "not_blocked", "It is not blocked.");
    if (body.decision === "block" && !there) throw invalid("decision", "gone", "The content is gone.");
    if (body.decision === "block" && !record.getBool("deleted")) {
      record.set("deleted", true);
      record.set("deleted_at", new DateTime());
      save();
      hidden = true;
    }
    for (const r of same) {
      r.set("status", DECISIONS[body.decision]);
      r.set("hidden", hidden);
      if (note) r.set("note", note);
      r.set("decided_at", new DateTime());
      txApp.save(r);
    }
    // What the group itself had deleted stays in its trash.
    if (body.decision === "restore" && there && hidden && record.getBool("deleted")) {
      record.set("deleted", false);
      record.set("deleted_at", "");
      save();
    }
    if (body.decision === "delete" && there) {
      record.set("deleted", true);
      if (record.getString("deleted_at") === "") record.set("deleted_at", new DateTime());
      record.set("purged", true);
      lib("trash").clearContent(record);
      save();
    }
  });
  return { status: DECISIONS[body.decision] };
}

/// Every night: finished reports go after three years.
function sweep(app) {
  const old = app.findRecordsByFilter(
    "content_reports", `status != "open" && status != "blocked" && decided_at < {:cutoff}`, "", 0, 0,
    { cutoff: new DateTime().addDate(0, 0, -KEEP_DAYS).string() },
  );
  for (const r of old) app.delete(r);
}

module.exports = { blocked, report, open, list, decide, sweep };
