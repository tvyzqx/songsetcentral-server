/// <reference path="../../pb_data/types.d.ts" />

// "diagnose": checks what usually goes wrong with a server at home or behind
// a proxy, and says for every finding what to do. Talks to nobody but this
// server itself, through its public address. The texts are in
// diagnose_texts.js.

const KEY = "check";
const MB = 1024 * 1024;

const state = () => require(`${__hooks}/lib/state.js`);
const ops = () => require(`${__hooks}/lib/operations.js`);

/// All checks: [{id, level: "ok" | "hint" | "warn" | "error", text, fix}].
function run(app, lang) {
  const texts = require(`${__hooks}/lib/diagnose_texts.js`).TEXTS[lang];
  const list = [];
  const add = (level, id, key, values) => {
    const t = texts[key || id];
    const text = typeof t.text === "function" ? t.text(values || {}) : t.text;
    const fix = level === "ok" ? "" : typeof t.fix === "function" ? t.fix(values || {}) : t.fix || "";
    list.push({ id, level, title: texts.titles[id], text, fix });
  };
  for (const check of [writable, room, clock, database, backups, network, mail]) {
    try {
      check(app, add, lang);
    } catch (err) {
      list.push({ id: check.name, level: "error", title: texts.titles[check.name] || check.name, text: String(err), fix: "" });
    }
  }
  return list;
}

function tryWrite(dir) {
  const path = `${dir}/.ssc-write`;
  $os.writeFile(path, "x", 0o600);
  $os.remove(path);
}

function writable(app, add) {
  const places = [app.dataDir(), require(`${__hooks}/lib/keys.js`).dir()];
  let bad = 0;
  for (const dir of places) {
    try {
      tryWrite(dir);
    } catch (err) {
      bad++;
      add("error", "writable", "notWritable", { dir, error: reason(err) });
    }
  }
  if (bad === 0) add("ok", "writable");
}

function room(app, add, lang) {
  const disk = require(`${__hooks}/lib/disk.js`);
  const used = disk.usage(app);
  // A backup needs as much as the data, a restore twice as much.
  const wanted = Math.max(500 * MB, 2 * (used.database + used.files));
  const gb = (n) => (n / (1024 * MB)).toFixed(1).replace(".", lang === "de" ? "," : ".");
  if (used.free === null) {
    try {
      disk.probe(app.dataDir());
      add("ok", "room", "roomProbe", { mb: disk.PROBE_MB });
    } catch (err) {
      add("error", "room", "roomFull", { error: reason(err) });
    }
    return;
  }
  const values = { free: gb(used.free), wanted: gb(wanted) };
  add(used.free < wanted / 4 ? "error" : used.free < wanted ? "warn" : "ok", "room", used.free < wanted ? "roomLittle" : "room", values);
}

/// Without a foreign clock: nothing in the data may lie in the future, and
/// the server's own time stamps are not from before this program.
function clock(app, add) {
  const now = Date.now();
  const row = new DynamicModel({ at: "" });
  app.db().newQuery("SELECT COALESCE(MAX(updated), '') AS at FROM users").one(row);
  const last = row.at ? new Date(row.at.replace(" ", "T")).getTime() : 0;
  const shown = new DateTime().time().local().format("2006-01-02 15:04 -07:00");
  if (now < Date.UTC(2026, 11, 1)) return add("error", "clock", "clockPast", { now: shown });
  if (last > now + 5 * 60 * 1000) return add("error", "clock", "clockBack", { now: shown });
  add("ok", "clock", "clock", { now: shown });
}

function database(app, add) {
  const row = new DynamicModel({ quick_check: "" });
  app.db().newQuery("PRAGMA quick_check(1)").one(row);
  add(row.quick_check === "ok" ? "ok" : "error", "database", row.quick_check === "ok" ? "database" : "databaseBroken");
}

function backups(app, add) {
  const list = require(`${__hooks}/lib/backups.js`).list(app);
  const { cron } = ops().backupConfig();
  const age = list.length ? (Date.now() - list[0].at) / 86400000 : null;
  if (cron === "") add("warn", "backups", "backupsOff");
  else if (age === null) add("hint", "backups", "backupsNone");
  else if (age > 2) add("warn", "backups", "backupsOld", { days: Math.floor(age) });
  else add("ok", "backups");

  const copies = require(`${__hooks}/lib/backup_copies.js`);
  let targets = [];
  try {
    targets = copies.targets();
  } catch (err) {
    add("error", "copies", "copiesBroken", { error: reason(err) });
    return;
  }
  const last = state().get(app, copies.STATE);
  if (targets.length === 0) add("warn", "copies", "copiesNone");
  else if (last && last.ok === false && !last.pending) {
    add("error", "copies", "copiesFailed", { error: last.targets.filter((t) => !t.ok).map((t) => t.error).join("; ") });
  } else add("ok", "copies", "copies", { targets: targets.map((t) => t.name).join(", ") });

  const trial = state().get(app, require(`${__hooks}/lib/trial.js`).STATE);
  if (trial && !trial.ok) add("error", "trial", "trialFailed", { error: trial.error });
  else if (trial) add("ok", "trial", "trial", { at: trial.at.substring(0, 10) });
}

/// The address people use, once around through everything in between.
function network(app, add) {
  const url = require(`${__hooks}/lib/invites.js`).baseUrl(app);
  const local = /^https?:\/\/(localhost|127\.)/.test(url);
  const home = /^http:\/\/(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|[^/:]+\.(local|lan|home\.arpa|fritz\.box)(:|$))/.test(url);
  if (local) add("warn", "https", "addressLocal", { url });
  else if (url.startsWith("http://") && !home) add("error", "https", "httpPublic", { url });
  else if (home) add("hint", "https", "httpHome", { url });

  const token = $security.randomString(32);
  state().set(app, KEY, { hash: $security.sha256(token), until: Date.now() + 120000 });
  // 11 MB: the largest file the app sends is 10 MB.
  const ask = (path, body) =>
    $http.send({
      url: `${url}${path}`, method: "POST", timeout: 30, body: body || "",
      headers: { "X-SSC-Check": token, "content-type": "application/octet-stream" },
    });
  let answer = null;
  try {
    answer = ask("/api/ssc/diagnose/echo");
  } catch (err) {
    const why = reason(err);
    const key = /no such host|server misbehaving/i.test(why) ? "dns"
      : /x509|certificate|tls/i.test(why) ? "certificate"
      : /refused/i.test(why) ? "refused" : home ? "unreachableHome" : "unreachable";
    return add("error", "https", key, { url, error: why });
  }
  if (answer.statusCode !== 200 || !answer.json || answer.json.echo !== true) {
    return add("error", "https", answer.statusCode >= 500 ? "proxyError" : "otherServer", { url, status: answer.statusCode });
  }
  if (url.startsWith("https://")) add("ok", "https", "https", { url });

  const seen = answer.json;
  const trusted = ops().trustedProxyHeaders() || [];
  if (seen.forwarded.length > 0 && trusted.length === 0) {
    add("error", "proxy", "proxyUnknown", { header: seen.forwarded[0] });
  } else if (seen.forwarded.length === 0 && trusted.length > 0) {
    add("warn", "proxy", "proxyMissing", { header: trusted[0] });
  } else if (trusted.length > 0 && !trusted.some((h) => seen.forwarded.some((f) => f.toLowerCase() === h.toLowerCase()))) {
    add("error", "proxy", "proxyWrong", { header: trusted.join(", "), found: seen.forwarded.join(", ") });
  } else {
    add("ok", "proxy", trusted.length > 0 ? "proxy" : "proxyNone", { header: trusted.join(", "), ip: seen.ip });
  }

  let big = null;
  try {
    big = ask("/api/ssc/diagnose/echo", "x".repeat(11 * MB));
  } catch (_) {
    big = null; // Cut off in the middle: the same finding.
  }
  if (big && big.statusCode === 200 && big.json && big.json.bytes === 11 * MB) add("ok", "upload");
  else add("error", "upload", "uploadSmall", { status: big ? big.statusCode : 0 });

  realtime(url, add);
}

/// The open line of realtime: it says something at once, or a proxy keeps it
/// back. $http waits for the end, which never comes, so curl looks; without
/// curl the operator's page checks it in the browser.
function realtime(url, add) {
  let output = "";
  try {
    // Ends with "timed out", as it should; what came before counts. The
    // address was checked by the settings, it has no quotes or spaces.
    output = toString($os.cmd("sh", "-c", `curl -sN --max-time 5 '${url}/api/realtime'; echo " exit $?"`).output());
  } catch (err) {
    output = String(err);
  }
  if (output.indexOf("PB_CONNECT") >= 0) add("ok", "realtime");
  else if (!/ exit \d+/.test(output) || / exit 127/.test(output)) add("hint", "realtime", "realtimePage", { url });
  else add("error", "realtime", "realtimeBlocked");
}

function mail(app, add) {
  if (!app.settings().smtp.enabled) return add("warn", "mail", "mailOff");
  const mails = require(`${__hooks}/lib/mails.js`);
  const last = state().get(app, mails.STATE) || {};
  if (last.error) return add("error", "mail", "mailFailed", { error: last.error, waiting: mails.waiting(app) });
  add(last.sentAt ? "ok" : "hint", "mail", last.sentAt ? "mail" : "mailUntried", { at: (last.sentAt || "").substring(0, 10) });
}

function reason(err) {
  return String(err).replace(/^(GoError|Error): /, "").substring(0, 300);
}

/// Whether the request comes from a check that runs right now.
function valid(e) {
  const expected = state().get(e.app, KEY);
  const token = e.request.header.get("X-SSC-Check") || "";
  return !!expected && token !== "" && expected.until > Date.now() && $security.equal($security.sha256(token), expected.hash);
}

/// POST /api/ssc/diagnose/echo: what of the request arrived here. Only for
/// the check itself; everybody else gets 404.
function echo(e) {
  if (!valid(e)) throw new NotFoundError("The requested resource wasn't found.");
  const forwarded = ["CF-Connecting-IP", "X-Real-IP", "X-Forwarded-For", "Fly-Client-IP", "True-Client-IP"]
    .filter((name) => e.request.header.get(name));
  return e.json(200, {
    echo: true,
    bytes: toBytes(e.request.body, 12 * MB).length,
    ip: e.realIP(),
    forwarded,
  });
}

const SIGNS = { ok: "✓", hint: "·", warn: "!", error: "✗" };

/// The result for the command, as text.
function report(list, lang) {
  const lines = list.map((c) => {
    const text = `${SIGNS[c.level]} ${c.title}: ${c.text}`;
    return c.fix ? `${text}\n    → ${c.fix}` : text;
  });
  const bad = list.filter((c) => c.level === "error").length;
  const warn = list.filter((c) => c.level === "warn").length;
  lines.push(
    "",
    lang === "de"
      ? bad + warn === 0 ? "Alles in Ordnung." : `${bad} Fehler, ${warn} ${warn === 1 ? "Warnung" : "Warnungen"}.`
      : bad + warn === 0 ? "Everything is fine." : `${bad} ${bad === 1 ? "error" : "errors"}, ${warn} ${warn === 1 ? "warning" : "warnings"}.`,
  );
  return lines.join("\n");
}

module.exports = { run, echo, report };
