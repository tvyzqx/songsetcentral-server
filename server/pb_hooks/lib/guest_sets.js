/// <reference path="../../pb_data/types.d.ts" />

// Singing along without the app and without an account (docs/PARTY-MODUS.md):
// a leader or planner releases a set for some hours, guests open
// `<server>/setlist#<token>`. The part after # never reaches a server in an
// address; the page sends it in the header X-SSC-Guest. Where the leader is
// comes from `stage_sessions`, as for the group itself.
// PocketBase runs every hook handler in its own context, so handlers load
// this module with require().
//
// The operator chooses `off`, `on` or `organizations`; with the last one the
// admins of each organization decide. For a private library one of the
// person's organizations is enough. Everything is checked again on each
// request, so an end counts at once, also when a message about it got lost.

const STATE = "guest_sets";
const MODES = ["off", "on", "organizations"];
const TOKEN_LENGTH = 40;
const MAX_HOURS = 24;
const USUAL_HOURS = 6;
const MAX_SONGS = 300;

function lib(name) {
  return require(`${__hooks}/lib/${name}.js`);
}

function invalid(field, code, message) {
  return new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

function find(app, collection, id) {
  if (!id) return null;
  try {
    return app.findRecordById(collection, id);
  } catch (_) {
    return null;
  }
}

/// Whether the collection is there: not before its migration.
function ready(app) {
  return !!app.findCollectionByNameOrId("organizations").fields.getByName("guest_sets");
}

// --- the switch --------------------------------------------------------------

function mode(app) {
  const saved = lib("state").get(app, STATE) || {};
  return MODES.includes(saved.mode) ? saved.mode : "off";
}

/// Saves what the operator chose. The caller ends what is not allowed any
/// more with [recheck].
function choose(app, value) {
  if (!MODES.includes(value)) throw invalid("mode", "invalid_mode", "Not off, on or organizations.");
  lib("state").set(app, STATE, { mode: value });
}

function allowed(app, band) {
  const now = mode(app);
  if (now !== "organizations") return now === "on";
  const org = find(app, "organizations", band.getString("organization"));
  if (!org) return false;
  if (!org.getBool("personal")) return org.getBool("guest_sets");
  return app.countRecords(
    "org_memberships",
    $dbx.exp(
      "user = {:user} AND deleted = FALSE AND organization IN " +
        "(SELECT id FROM organizations WHERE guest_sets = TRUE AND personal = FALSE AND deleted = FALSE)",
      { user: org.getString("owner") },
    ),
  ) > 0;
}

// --- who and what ------------------------------------------------------------

/// Whether [userId] plans sets in this group; the same people as for turning
/// pages together.
function plans(app, band, userId) {
  const count = (collection, where, bind) =>
    app.countRecords(collection, $dbx.exp(`user = {:user} AND deleted = FALSE AND ${where}`, { user: userId, ...bind }));
  return count("memberships", "band = {:band} AND role IN ('admin', 'planner')", { band: band.id }) > 0 ||
    count("org_memberships", "organization = {:org} AND role = 'admin'", { org: band.getString("organization") }) > 0;
}

/// The group, for somebody who plans its sets; the same answer for one that
/// does not exist.
function plannedBand(app, id, userId) {
  const band = find(app, "bands", id);
  const org = band && find(app, "organizations", band.getString("organization"));
  if (!org || band.getBool("deleted") || org.getBool("deleted") || !plans(app, band, userId)) {
    throw new NotFoundError("The requested resource wasn't found.");
  }
  return { band, org };
}

function parse(record, field, empty) {
  try {
    return JSON.parse(record.getString(field) || "null") || empty;
  } catch (_) {
    return empty;
  }
}

/// The songs of a set by the id of their entry.
function entries(set) {
  const out = {};
  const items = parse(set, "items", []);
  for (const i of Array.isArray(items) ? items : []) {
    if (i && typeof i === "object" && typeof i.id === "string" && typeof i.song === "string" && i.song) out[i.id] = i.song;
  }
  return out;
}

/// Which of [ids] the group sees right now, as {id: true}. One small query: a
/// song can be large, and a hundred guests ask at the same time.
function seen(app, band, ids) {
  const out = {};
  if (ids.length === 0) return out;
  const bind = { org: band.getString("organization"), band: band.id };
  const names = ids.map((id, i) => {
    bind[`s${i}`] = id;
    return `{:s${i}}`;
  });
  const rows = arrayOf(new DynamicModel({ id: "" }));
  app.db().newQuery(
    `SELECT id FROM songs WHERE id IN (${names.join(",")}) AND deleted = FALSE AND organization = {:org} ` +
      "AND (all_groups = TRUE OR instr(groups, {:band}) > 0)",
  ).bind(bind).all(rows);
  for (const r of rows) out[r.id] = true;
  return out;
}

/// What the app sent, reduced to what the page shows. Chords only when they
/// were released; without that they do not even get into the database.
function clean(app, band, set, sent, chords) {
  if (!Array.isArray(sent) || sent.length === 0) throw invalid("songs", "validation_required", "No song.");
  if (sent.length > MAX_SONGS) throw invalid("songs", "too_many_songs", `At most ${MAX_SONGS} songs.`);
  const text = (value, max) => (typeof value === "string" ? value.substring(0, max) : "");
  const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);
  const there = entries(set);
  const visible = seen(app, band, Object.keys(there).map((item) => there[item]));
  const used = {};
  const songs = sent.map((s) => {
    const item = s && typeof s === "object" ? text(s.item, 80) : "";
    if (!there[item] || used[item] || !visible[there[item]]) {
      throw invalid("songs", "unknown_song", "A song is not in the set, or the group does not have it.");
    }
    used[item] = true;
    return {
      item,
      title: text(s.title, 500),
      artist: text(s.artist, 300),
      sections: list(s.sections, 200).map((x) => ({
        kind: text(x && x.kind, 20),
        label: text(x && x.label, 100),
        lines: list(x && x.lines, 1000).map((line) =>
          list(line, 200).map((p) => [chords ? text(p && p[0], 30) : "", text(p && p[1], 2000)])),
      })),
    };
  });
  return { songs, items: songs.map((s) => [s.item, there[s.item]]) };
}

function hoursOf(value) {
  if (value === undefined || value === null) return USUAL_HOURS;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > MAX_HOURS) {
    throw invalid("hours", "invalid_hours", `A whole number from 1 to ${MAX_HOURS}.`);
  }
  return n;
}

const untilIn = (hours) => new Date(Date.now() + hours * 3600 * 1000).toISOString().replace("T", " ");

function bodyOf(e) {
  // Plain values instead of Go's.
  return JSON.parse(JSON.stringify(e.requestInfo().body || {}));
}

function setOf(app, band, id) {
  const set = find(app, "setlists", id);
  if (!set || set.getBool("deleted") || set.getString("band") !== band.id) {
    throw invalid("set", "unknown_set", "The group does not have this set.");
  }
  return set;
}

/// Whether the release still counts: time, switch, set, and that whoever made
/// it may still do so.
function valid(app, record) {
  if (record.getDateTime("until").unix() <= Date.now() / 1000) return false;
  const band = find(app, "bands", record.getString("band"));
  const org = band && find(app, "organizations", band.getString("organization"));
  const set = find(app, "setlists", record.getString("set"));
  return !!org && !!set && !band.getBool("deleted") && !org.getBool("deleted") && !set.getBool("deleted") &&
    org.getString("private_until") === "" && allowed(app, band) && plans(app, band, record.getString("created_by"));
}

function ofBand(app, bandId) {
  try {
    return app.findFirstRecordByData("guest_sets", "band", bandId);
  } catch (_) {
    return null;
  }
}

// --- for the app -------------------------------------------------------------

const itemsOf = (record) => parse(record, "items", []).map(([item]) => item);

function view(record, userId) {
  return {
    id: record.id,
    set: record.getString("set"),
    until: record.getString("until"),
    chords: record.getBool("chords"),
    mine: record.getString("created_by") === userId,
    items: itemsOf(record),
  };
}

/// GET /api/ssc/guest-sets/{id}: whether the group {id} may, and what it
/// shows at the moment.
function show(e) {
  const { band, org } = plannedBand(e.app, e.request.pathValue("id"), e.auth.id);
  const record = ofBand(e.app, band.id);
  return e.json(200, {
    mode: mode(e.app),
    allowed: allowed(e.app, band) && org.getString("private_until") === "",
    release: record && valid(e.app, record) ? view(record, e.auth.id) : null,
  });
}

/// POST /api/ssc/guest-sets: releases a set. A former release of the group
/// ends, and with it its address.
function create(e) {
  const body = bodyOf(e);
  const hours = hoursOf(body.hours);
  const token = $security.randomString(TOKEN_LENGTH);
  let record = null;
  e.app.runInTransaction((app) => {
    const { band, org } = plannedBand(app, String(body.band || ""), e.auth.id);
    if (!allowed(app, band) || org.getString("private_until") !== "") {
      throw new ForbiddenError("Showing sets to guests is not allowed here.", {
        guest_sets: new ValidationError("guests_not_allowed", "Showing sets to guests is not allowed here."),
      });
    }
    const set = setOf(app, band, String(body.set || ""));
    const { songs, items } = clean(app, band, set, body.songs, body.chords === true);
    const before = ofBand(app, band.id);
    if (before) app.delete(before);
    record = new Record(app.findCollectionByNameOrId("guest_sets"));
    record.set("band", band.id);
    record.set("set", set.id);
    record.set("created_by", e.auth.id);
    record.set("token_hash", $security.sha256(token));
    record.set("chords", body.chords === true);
    record.set("items", items);
    record.set("songs", songs);
    record.set("until", untilIn(hours));
    app.save(record);
  });
  return e.json(200, { ...view(record, e.auth.id), url: `${lib("invites").baseUrl(e.app)}/setlist#${token}` });
}

/// A release for somebody who plans the sets of its group.
function owned(app, id, userId) {
  const record = find(app, "guest_sets", id);
  if (!record) throw new NotFoundError("The requested resource wasn't found.");
  plannedBand(app, record.getString("band"), userId);
  return record;
}

/// PATCH /api/ssc/guest-sets/{id}: other songs, chords or hours; the address
/// stays. Only whoever released it: the texts come from their device.
function update(e) {
  const body = bodyOf(e);
  let record = null;
  e.app.runInTransaction((app) => {
    record = owned(app, e.request.pathValue("id"), e.auth.id);
    if (record.getString("created_by") !== e.auth.id || !valid(app, record)) {
      throw new NotFoundError("The requested resource wasn't found.");
    }
    if (body.songs !== undefined || body.chords !== undefined) {
      const band = app.findRecordById("bands", record.getString("band"));
      const chords = body.chords === undefined ? record.getBool("chords") : body.chords === true;
      const sent = body.songs === undefined ? parse(record, "songs", []) : body.songs;
      const { songs, items } = clean(app, band, setOf(app, band, record.getString("set")), sent, chords);
      record.set("items", items);
      record.set("songs", songs);
      record.set("chords", chords);
    }
    if (body.hours !== undefined) record.set("until", untilIn(hoursOf(body.hours)));
    app.save(record);
  });
  tell(e.app, record.id, { changed: true });
  return e.json(200, view(record, e.auth.id));
}

/// DELETE /api/ssc/guest-sets/{id}: ends it at once. Everybody who plans the
/// sets of the group can.
function end(e) {
  e.app.delete(owned(e.app, e.request.pathValue("id"), e.auth.id));
  return e.json(200, { release: null });
}

// --- for guests --------------------------------------------------------------

/// Where the leader is: the entry, '' for one that is not shown; null when
/// the person who released it does not lead with this set.
function position(app, record, session, shown) {
  if (!session || session.getString("leader") !== record.getString("created_by") ||
      session.getString("set") !== record.getString("set") ||
      session.getString("updated") < record.getString("created")) return null;
  const item = session.getString("item");
  const place = parse(session, "place", {});
  const part = Number(place.f);
  return {
    item: shown.indexOf(item) >= 0 ? item : "",
    part: part > 0 && part <= 1 ? part : 0,
    active: session.getBool("active"),
    step: session.getInt("step"),
  };
}

function sessionOf(app, bandId) {
  try {
    return app.findFirstRecordByData("stage_sessions", "band", bandId);
  } catch (_) {
    return null;
  }
}

/// The entries whose songs the group still has.
function shownItems(app, record, band, set) {
  const there = entries(set);
  const items = parse(record, "items", []).filter(([item, song]) => there[item] === song);
  const visible = seen(app, band, items.map(([, song]) => song));
  return items.filter(([, song]) => visible[song]).map(([item]) => item);
}

/// GET /api/ssc/guest-set, with the secret in the header X-SSC-Guest. `?v=`
/// is the state the page has: when it is the same, the texts are left out.
function read(e) {
  const app = e.app;
  const h = e.response.header();
  h.set("Cache-Control", "private, no-store");
  h.set("X-Robots-Tag", "noindex");
  const token = e.request.header.get("X-SSC-Guest") || "";
  let record = null;
  if (/^[A-Za-z0-9]{40}$/.test(token)) {
    try {
      record = app.findFirstRecordByData("guest_sets", "token_hash", $security.sha256(token));
    } catch (_) {
      record = null;
    }
  }
  // The same answer for a wrong address and one that ended.
  if (!record || !valid(app, record)) throw new NotFoundError("The requested resource wasn't found.");
  const band = app.findRecordById("bands", record.getString("band"));
  const set = app.findRecordById("setlists", record.getString("set"));
  const items = shownItems(app, record, band, set);
  const version = $security.sha256(`${record.getString("updated")} ${items.join(" ")}`).substring(0, 16);
  const answer = {
    topic: topic(record.id),
    version,
    seconds: Math.max(0, Math.floor(record.getDateTime("until").unix() - Date.now() / 1000)),
    now: position(app, record, sessionOf(app, record.getString("band")), items),
  };
  if (e.request.url.query().get("v") !== version) {
    answer.name = set.getString("name");
    answer.chords = record.getBool("chords");
    // Usually as they are stored, without taking them apart.
    answer.songs = items.length === parse(record, "items", []).length
      ? record.get("songs")
      : parse(record, "songs", []).filter((s) => items.indexOf(s.item) >= 0);
  }
  return e.json(200, answer);
}

/// What an open page listens to. The id is known only to who has the secret.
function topic(id) {
  return `ssc-guests/${id}`;
}

function tell(app, id, data) {
  const name = topic(id);
  const clients = app.subscriptionsBroker().clients();
  let message = null;
  for (const key in clients) {
    if (!clients[key].hasSubscription(name)) continue;
    message = message || new SubscriptionMessage({ name, data: JSON.stringify(data) });
    clients[key].send(message);
  }
}

/// The leader turned a page.
function moved(app, session) {
  const record = ofBand(app, session.getString("band"));
  if (!record) return;
  const now = position(app, record, session, itemsOf(record));
  if (now) tell(app, record.id, { now });
}

/// The record is gone, for whatever reason.
function ended(app, record) {
  tell(app, record.id, { ended: true });
}

/// Ends every release that does not count any more. After changes of rights,
/// switches and sets, and every minute.
function recheck(app) {
  if (!ready(app) || app.countRecords("guest_sets") === 0) return 0;
  let count = 0;
  for (const record of app.findRecordsByFilter("guest_sets", "id != ''", "", 0, 0)) {
    if (valid(app, record)) continue;
    app.delete(record);
    count++;
  }
  return count;
}

/// Every minute, a word on every open line: proxies such as Cloudflare cut one
/// that is silent for the length of a song, and a guest would miss the next
/// page until the browser is back.
function minute(app) {
  recheck(app);
  if (!ready(app) || app.countRecords("guest_sets") === 0) return;
  for (const r of app.findRecordsByFilter("guest_sets", "id != ''", "", 0, 0)) tell(app, r.id, { alive: true });
}

/// A song or a set of a group with a release changed: the pages ask again.
function changed(app, record) {
  if (!ready(app) || app.countRecords("guest_sets") === 0) return;
  recheck(app);
  const set = record.collection().name === "setlists" ? record.id : "";
  for (const r of app.findRecordsByFilter("guest_sets", "id != ''", "", 0, 0)) {
    if (set ? r.getString("set") === set
      : parse(r, "items", []).some(([, song]) => song === record.id)) tell(app, r.id, { changed: true });
  }
}

/// For the operator's page: no names, no titles.
function numbers(app) {
  if (!ready(app)) return null;
  return { mode: mode(app), count: app.countRecords("guest_sets") };
}

module.exports = {
  MODES, ready, mode, choose, show, create, update, end, read, moved, ended, recheck, minute, changed, numbers,
};
