/// <reference path="../../pb_data/types.d.ts" />

// What whoever runs the server sees at /operator (superusers only): version,
// disk space, backups, mail and errors. The status never says what the groups
// store: numbers, but no names, titles or addresses of people. Organizations
// and accounts, which need names, are in lib/manage.js.

const ERRORS = 30;
const STARTED = "sscStarted";

/// Notes when the server started.
function started(app) {
  app.store().set(STARTED, new Date().toISOString());
}

/// A line of the log without anything a person entered: ids, addresses,
/// tokens and quoted values go.
function harmless(text) {
  return String(text)
    .replace(/^(GoError|Error): /, "")
    .replace(/[^\s<>"']+@[^\s<>"',;:]+/g, "…")
    .replace(/"[^"]*"|“[^”]*”|'[^']*'/g, "“…”")
    .replace(/\?[^\s]*/g, "")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}|[A-Za-z0-9_.-]{15,}/g, "…")
    .substring(0, 200);
}

/// Path of a request with names of our routes only.
function route(path) {
  return String(path)
    .split("?")[0]
    .split("/")
    .map((part, i) => (i > 0 && /^(?:[0-9a-f-]{36}|[A-Za-z0-9]{15,})$/.test(part) ? "…" : part))
    .join("/")
    .replace(/[^A-Za-z0-9_\-./…]/g, "…")
    .substring(0, 120);
}

/// The latest problems of the server itself, equal ones together. Requests
/// that were refused (400 to 499) are everyday business and left out.
function errors(app) {
  const rows = arrayOf(new DynamicModel({ created: "", message: "", data: "" }));
  app
    .auxDB()
    .newQuery(
      "SELECT created, message, data FROM _logs WHERE level >= 8 AND (json_extract(data, '$.type') IS NULL " +
        "OR json_extract(data, '$.type') != 'request' OR json_extract(data, '$.status') >= 500 " +
        "OR json_extract(data, '$.status') = 0) ORDER BY created DESC LIMIT 500",
    )
    .all(rows);
  const list = [];
  for (const row of rows) {
    let data = {};
    try {
      data = JSON.parse(row.data) || {};
    } catch (_) {
      data = {};
    }
    const request = data.type === "request";
    const what = request ? `${data.method} ${route(data.url)}` : harmless(row.message);
    const why = harmless(data.error || data.details || "");
    const same = list.filter((x) => x.what === what && x.why === why)[0];
    if (same) same.count++;
    else if (list.length < ERRORS) list.push({ at: row.created, what, why, count: 1 });
  }
  return list;
}

function count(app, table, where) {
  const row = new DynamicModel({ n: 0 });
  app.db().newQuery(`SELECT COUNT(*) AS n FROM ${table}${where ? ` WHERE ${where}` : ""}`).one(row);
  return Number(row.n);
}

/// GET /api/ssc/operator/status
function status(e) {
  const app = e.app;
  const lib = (name) => require(`${__hooks}/lib/${name}.js`);
  const state = lib("state");
  const copies = lib("backup_copies");
  const { cron, keep } = lib("operations").backupConfig();
  let targets = [];
  let targetError = "";
  try {
    targets = copies.targets().map((t) => t.name);
  } catch (err) {
    targetError = String(err).replace(/^Error: /, "");
  }
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, {
    version: lib("compat").serverVersion() || "dev",
    started: app.store().get(STARTED) || "",
    now: new Date().toISOString(),
    address: lib("invites").baseUrl(app),
    counts: {
      organizations: count(app, "organizations", "deleted = FALSE AND personal = FALSE"),
      groups: count(app, "bands", "deleted = FALSE AND organization NOT IN (SELECT id FROM organizations WHERE personal = TRUE)"),
      accounts: count(app, "users"),
      songs: count(app, "songs", "deleted = FALSE"),
    },
    disk: lib("disk").usage(app),
    privateLibraries: lib("private").numbers(app),
    guestSets: lib("guest_sets").numbers(app),
    copies: { mode: lib("copies").mode(app) },
    registration: lib("registration").mode(),
    legal: { missing: lib("legal").missing(app), documents: lib("legal").documents(app) },
    openReports: lib("content_reports").open(app),
    backups: {
      cron, keep,
      list: lib("backups").list(app).slice(0, 50),
      targets, targetError,
      encrypted: targets.length > 0 && copies.encrypts(),
      copy: state.get(app, copies.STATE),
      trial: state.get(app, lib("trial").STATE),
    },
    mail: {
      enabled: app.settings().smtp.enabled,
      ...(state.get(app, lib("mails").STATE) || {}),
      waiting: lib("mails").waiting(app),
      box: lib("mail_settings").show(app),
    },
    errors: errors(app),
  });
}

function langOf(e) {
  return require(`${__hooks}/lib/lang.js`).of((e.requestInfo().body || {}).lang);
}

/// POST /api/ssc/operator/{action}
function act(e) {
  const app = e.app;
  const action = e.request.pathValue("action");
  if (action === "backup") {
    const name = require(`${__hooks}/lib/backups.js`).create(app, "");
    return e.json(200, { name });
  }
  if (action === "trial-restore") {
    return e.json(200, require(`${__hooks}/lib/trial.js`).run(app));
  }
  if (action === "diagnose") {
    return e.json(200, { checks: require(`${__hooks}/lib/diagnose.js`).run(app, langOf(e)) });
  }
  if (action === "private-libraries") {
    // The switch, the space per person, or deleting at once what is no
    // longer allowed.
    const own = require(`${__hooks}/lib/private.js`);
    const body = e.requestInfo().body || {};
    let deleted = 0;
    app.runInTransaction((txApp) => {
      own.choose(txApp, { mode: body.mode, limitMb: body.limit_mb });
      if (body.delete_now === true) deleted = own.removeEnding(txApp, body.confirm);
    });
    return e.json(200, { deleted, ...own.numbers(app) });
  }
  if (action === "guest-sets") {
    // Who may show sets to guests; "off" ends every release at once.
    const guests = require(`${__hooks}/lib/guest_sets.js`);
    guests.choose(app, (e.requestInfo().body || {}).mode);
    const ended = guests.recheck(app);
    return e.json(200, { ended, ...guests.numbers(app) });
  }
  if (action === "copies") {
    // Who decides whether members may copy songs for themselves.
    const copies = require(`${__hooks}/lib/copies.js`);
    app.runInTransaction((txApp) => copies.choose(txApp, (e.requestInfo().body || {}).mode));
    return e.json(200, { mode: copies.mode(app) });
  }
  if (action === "legal") {
    // The operator's own legal notice, privacy policy or terms.
    const legal = require(`${__hooks}/lib/legal.js`);
    app.runInTransaction((txApp) => legal.save(txApp, e.requestInfo().body || {}));
    return e.json(200, { missing: legal.missing(app), documents: legal.documents(app) });
  }
  if (action === "report") {
    return e.json(200, require(`${__hooks}/lib/content_reports.js`).decide(e, e.requestInfo().body || {}));
  }
  if (action === "mail-settings") {
    // The mailbox; it counts only once a mail went out through it.
    const box = require(`${__hooks}/lib/mail_settings.js`);
    const problem = box.save(app, e.requestInfo().body || {}, e.auth.email(), langOf(e));
    return e.json(200, problem ? { ok: false, error: problem } : { ok: true, box: box.show(app) });
  }
  if (action === "email-confirmation") {
    // Whether new accounts have to open the link in a mail.
    require(`${__hooks}/lib/registration.js`).chooseVerification(app, (e.requestInfo().body || {}).mode);
    return e.json(200, require(`${__hooks}/lib/mail_settings.js`).show(app).confirm);
  }
  if (action === "test-mail") {
    // Only to the operator who is signed in.
    try {
      require(`${__hooks}/lib/mails.js`).test(app, e.auth.email(), langOf(e));
    } catch (err) {
      return e.json(200, { ok: false, error: harmless(err) });
    }
    return e.json(200, { ok: true });
  }
  const manage = require(`${__hooks}/lib/manage.js`);
  if (manage.ACTIONS.indexOf(action) >= 0) return manage.act(e, action);
  throw new NotFoundError("The requested resource wasn't found.");
}

module.exports = { started, status, act };
