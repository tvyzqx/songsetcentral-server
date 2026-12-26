/// <reference path="../../pb_data/types.d.ts" />

// Read-only keys for a group's own website: the next dates, the sets or the
// song titles as JSON, nothing else. A key on a website is no secret, so it
// opens only what may be on a poster: no texts, no files, no names of
// people, no notes.
//
// Off for an organization until an admin sets `organizations.read_keys`.
// Leaders make and revoke keys for their group; a key ends after at most two
// years.

const SCOPES = ["events", "setlists", "songs"];
const MAX_DAYS = 730;
const MAX_KEYS = 20;
const PER_MINUTE = 60;
const LIMIT = 500;

function refuse(field, code, message) {
  throw new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

/// The group, when [userId] leads it or administers its organization.
function ledBand(app, bandId, userId) {
  let band = null;
  try {
    band = app.findRecordById("bands", String(bandId || ""));
  } catch (_) {
    band = null;
  }
  if (!band || band.getBool("deleted") || !require(`${__hooks}/lib/versions.js`).isLeader(app, band, userId)) {
    throw new NotFoundError("The requested resource wasn't found.");
  }
  return band;
}

function enabled(app, band) {
  const org = app.findRecordById("organizations", band.getString("organization"));
  return org.getBool("read_keys") && !org.getBool("deleted");
}

/// POST /api/ssc/read-keys {band, name, scopes, days}: the key is in the
/// answer once and never again.
function create(e) {
  const body = e.requestInfo().body || {};
  const band = ledBand(e.app, body.band, e.auth.id);
  if (!enabled(e.app, band)) {
    throw new ForbiddenError("An admin of the organization has to turn on keys first.", {
      band: new ValidationError("read_keys_off", "An admin of the organization has to turn on keys first."),
    });
  }
  const name = require(`${__hooks}/lib/names.js`).clean(typeof body.name === "string" ? body.name : "");
  if (!name || name.length > 100) refuse("name", "validation_required", "Name the key, at most 100 characters.");
  const scopes = Array.isArray(body.scopes) ? [...new Set(body.scopes)] : [];
  if (scopes.length === 0 || scopes.some((s) => SCOPES.indexOf(s) < 0)) {
    refuse("scopes", "invalid_scopes", `Choose from: ${SCOPES.join(", ")}.`);
  }
  const days = Number(body.days === undefined ? 365 : body.days);
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
    refuse("days", "invalid_days", `Between 1 and ${MAX_DAYS} days.`);
  }
  const key = `ssc_${$security.randomString(40)}`;
  let record = null;
  e.app.runInTransaction((txApp) => {
    const now = new DateTime().string();
    const active = txApp.countRecords(
      "read_keys", $dbx.exp("band = {:band} AND revoked = FALSE AND expires > {:now}", { band: band.id, now }),
    );
    if (active >= MAX_KEYS) refuse("band", "too_many_keys", `At most ${MAX_KEYS} keys per group.`);
    record = new Record(txApp.findCollectionByNameOrId("read_keys"));
    record.set("band", band.id);
    record.set("name", name);
    record.set("scopes", scopes);
    record.set("key_hash", $security.sha256(key));
    record.set("created_by", e.auth.id);
    record.set("expires", new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().replace("T", " "));
    txApp.save(record);
    require(`${__hooks}/lib/audit.js`).add(txApp, {
      organization: band.getString("organization"), actor: e.auth.id, action: "read_key_created",
      band: band.getString("name"), details: { title: name, scopes },
    });
  });
  return e.json(200, { id: record.id, key, expires: record.getDateTime("expires").string() });
}

/// POST /api/ssc/read-keys/{id}/revoke: for good.
function revoke(e) {
  let record = null;
  try {
    record = e.app.findRecordById("read_keys", e.request.pathValue("id"));
  } catch (_) {
    throw new NotFoundError("The requested resource wasn't found.");
  }
  const band = ledBand(e.app, record.getString("band"), e.auth.id);
  if (!record.getBool("revoked")) {
    e.app.runInTransaction((txApp) => {
      record.set("revoked", true);
      txApp.save(record);
      require(`${__hooks}/lib/audit.js`).add(txApp, {
        organization: band.getString("organization"), actor: e.auth.id, action: "read_key_revoked",
        band: band.getString("name"), details: { title: record.getString("name") },
      });
    });
  }
  return e.noContent(204);
}

/// The key of the request, checked; null when it opens nothing.
function check(app, header, scope) {
  const m = /^(ssc_[A-Za-z0-9]{40})$/.exec((header || "").trim());
  if (!m) return null;
  let record = null;
  try {
    record = app.findFirstRecordByData("read_keys", "key_hash", $security.sha256(m[1]));
  } catch (_) {
    return null;
  }
  if (record.getBool("revoked") || record.getDateTime("expires").unix() < Date.now() / 1000) return null;
  if (record.getStringSlice("scopes").indexOf(scope) < 0) return null;
  const band = app.findRecordById("bands", record.getString("band"));
  if (band.getBool("deleted") || !enabled(app, band)) return null;
  return { record, band };
}

/// At most [PER_MINUTE] requests a minute per key, on top of the server's
/// limit per address.
function overLimit(app, id) {
  const key = `sscReadKey:${id}`;
  const minute = Math.floor(Date.now() / 60000);
  const last = app.store().get(key);
  const count = last && last.minute === minute ? last.count + 1 : 1;
  app.store().set(key, { minute, count });
  return count > PER_MINUTE;
}

/// GET /api/ssc/read/{what} with the key in the header X-SSC-Key. Not in
/// Authorization, which PocketBase refuses for anything but its own tokens.
function read(e) {
  const what = e.request.pathValue("what");
  if (SCOPES.indexOf(what) < 0) throw new NotFoundError();
  const access = check(e.app, e.request.header.get("X-SSC-Key"), what);
  if (!access) throw new UnauthorizedError("The key is not valid for this.");
  const h = e.response.header();
  if (overLimit(e.app, access.record.id)) {
    h.set("Retry-After", "60");
    throw new TooManyRequestsError("Too many requests with this key.");
  }
  // By day, so reading does not write every time.
  const today = new Date().toISOString().substring(0, 10);
  if (access.record.getString("last_used").substring(0, 10) !== today) {
    e.app.db().newQuery("UPDATE read_keys SET last_used = {:today} WHERE id = {:id}")
      .bind({ today: `${today} 00:00:00.000Z`, id: access.record.id }).execute();
  }
  h.set("Cache-Control", "private, max-age=60");
  return e.json(200, { group: access.band.getString("name"), items: DATA[what](e.app, access.band) });
}

const iso = (record, field) => record.getString(field).replace(" ", "T");

/// Yesterday: a concert of tonight stays until it is over everywhere.
const recent = () => new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().replace("T", " ");

function songOf(app, band, id) {
  let song = null;
  try {
    song = app.findRecordById("songs", id);
  } catch (_) {
    return null;
  }
  // Only what the group itself sees.
  if (song.getBool("deleted") || song.getString("organization") !== band.getString("organization")) return null;
  if (!song.getBool("all_groups") && song.getStringSlice("groups").indexOf(band.id) < 0) return null;
  return { title: song.getString("title"), artist: artist(song) };
}

/// The artist is a line in the text ({artist: …}) or in `meta`.
function artist(song) {
  try {
    const meta = JSON.parse(song.getString("meta") || "{}") || {};
    if (typeof meta.artist === "string") return meta.artist.substring(0, 300);
  } catch (_) {
    // Then from the text.
  }
  const m = /^\s*\{\s*(?:artist|a)\s*:\s*([^}]*)\}/im.exec(song.getString("chordpro"));
  return m ? m[1].trim().substring(0, 300) : "";
}

const DATA = {
  events: (app, band) =>
    app
      .findRecordsByFilter(
        "events",
        "band = {:band} && deleted = false && (starts_at >= {:from} || ends_at >= {:from})",
        "starts_at", LIMIT, 0, { band: band.id, from: recent() },
      )
      .map((r) => ({
        title: r.getString("title"),
        type: r.getString("type"),
        starts_at: iso(r, "starts_at"),
        ends_at: iso(r, "ends_at"),
        location: r.getString("location"),
      })),
  setlists: (app, band) =>
    app
      .findRecordsByFilter(
        "setlists",
        "band = {:band} && deleted = false && archived = false && template = false && gig_date >= {:from}",
        "gig_date", 100, 0, { band: band.id, from: recent() },
      )
      .map((r) => {
        let items = [];
        try {
          items = JSON.parse(r.getString("items") || "[]") || [];
        } catch (_) {
          items = [];
        }
        return {
          name: r.getString("name"),
          date: iso(r, "gig_date"),
          venue: r.getString("venue"),
          songs: items.filter((i) => i && i.song).map((i) => songOf(app, band, String(i.song))).filter((s) => s),
        };
      }),
  songs: (app, band) =>
    app
      .findRecordsByFilter(
        "songs",
        "organization = {:org} && deleted = false && (all_groups = true || groups ~ {:band})",
        "title", LIMIT, 0, { org: band.getString("organization"), band: band.id },
      )
      .map((r) => ({ title: r.getString("title"), artist: artist(r) })),
};

module.exports = { SCOPES, create, revoke, read };
