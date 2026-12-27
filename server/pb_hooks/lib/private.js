/// <reference path="../../pb_data/types.d.ts" />

// Private libraries (docs/MEINE-BIBLIOTHEK.md): the songs of one person, on
// all their devices. Each is an organization of its own with one group and
// one member. PocketBase runs every hook handler in its own context, so
// handlers load this module with require().
//
// The operator chooses `off`, `on` or `organizations`; with the last one the
// admins of each organization decide, and one that allows it is enough. The
// person turns it on in any case. When nobody allows it any more, the library
// can be read for 30 more days and then goes; the devices keep everything.

const STATE = "private_libraries";
const MODES = ["off", "on", "organizations"];
const DEFAULT_LIMIT_MB = 1024;
const MAX_LIMIT_MB = 1024 * 1024;
const GRACE_DAYS = 30;
const NAME = "Private Bibliothek";

/// Whether the fields are there: not before their migration (the backup
/// before an update, tests of older schemas).
function ready(app) {
  return !!app.findCollectionByNameOrId("organizations").fields.getByName("personal");
}

function state() {
  return require(`${__hooks}/lib/state.js`);
}

/// What the operator chose: {mode, limitMb}.
function settings(app) {
  const saved = state().get(app, STATE) || {};
  return {
    mode: MODES.includes(saved.mode) ? saved.mode : "off",
    limitMb: Number(saved.limitMb) > 0 ? Number(saved.limitMb) : DEFAULT_LIMIT_MB,
  };
}

function invalid(field, code, message) {
  return new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

/// Saves what the operator chose; what is not given stays.
function choose(app, { mode, limitMb }) {
  const next = settings(app);
  if (mode !== undefined) {
    if (!MODES.includes(mode)) throw invalid("mode", "invalid_mode", "Not off, on or organizations.");
    next.mode = mode;
  }
  if (limitMb !== undefined) {
    const n = Number(limitMb);
    if (!Number.isInteger(n) || n < 1 || n > MAX_LIMIT_MB) {
      throw invalid("limit_mb", "invalid_limit", `A whole number from 1 to ${MAX_LIMIT_MB}.`);
    }
    next.limitMb = n;
  }
  state().set(app, STATE, next);
  refreshAll(app);
}

function allowed(app, userId) {
  const { mode } = settings(app);
  if (mode !== "organizations") return mode === "on";
  return app.countRecords(
    "org_memberships",
    $dbx.exp(
      "user = {:user} AND deleted = FALSE AND organization IN " +
        "(SELECT id FROM organizations WHERE private_libraries = TRUE AND personal = FALSE AND deleted = FALSE)",
      { user: userId },
    ),
  ) > 0;
}

/// The person's library, also a closed one; null when there is none.
function of(app, userId) {
  if (!userId || !ready(app)) return null;
  try {
    return app.findFirstRecordByData("organizations", "owner", userId);
  } catch (_) {
    return null;
  }
}

/// Starts or ends the 30 days of one library, as the switches are now.
function refreshLibrary(app, org) {
  if (!org || org.getBool("purged")) return;
  const may = allowed(app, org.getString("owner"));
  const ending = org.getString("private_until") !== "";
  if (may !== ending) return;
  org.set("private_until", may ? "" : new DateTime().addDate(0, 0, GRACE_DAYS));
  app.save(org);
}

/// After a change of the person's memberships.
function refresh(app, userId) {
  refreshLibrary(app, of(app, userId));
}

function all(app, filter) {
  return app.findRecordsByFilter(
    "organizations", `personal = true && purged = false${filter ? ` && ${filter}` : ""}`, "", 0, 0,
  );
}

/// After a change of the server's or an organization's switch.
function refreshAll(app) {
  if (!ready(app)) return;
  for (const org of all(app)) refreshLibrary(app, org);
}

/// Deletes a library for good.
function remove(app, org) {
  require(`${__hooks}/lib/organizations.js`).purge(app, org);
}

/// The daily run: libraries whose 30 days are over.
function sweep(app) {
  if (!ready(app)) return 0;
  // Should a change ever have been missed, nobody loses a library over it.
  refreshAll(app);
  const now = new DateTime();
  let count = 0;
  for (const org of all(app, "private_until != ''")) {
    if (!org.getDateTime("private_until").before(now)) continue;
    remove(app, org);
    count++;
  }
  return count;
}

/// What the person's app shows. Also what is in the way of turning it on.
function info(app, userId) {
  const org = of(app, userId);
  const { mode, limitMb } = settings(app);
  const out = { mode, allowed: allowed(app, userId), active: false };
  if (!org || org.getBool("deleted")) return out;
  const band = app.findFirstRecordByFilter("bands", "organization = {:org} && deleted = false", { org: org.id });
  return {
    ...out,
    active: true,
    organization: org.id,
    band: band.id,
    // Set: only reading, until then.
    until: org.getString("private_until"),
    usedBytes: require(`${__hooks}/lib/storage.js`).usage(app, org.id).used,
    limitBytes: limitMb * 1024 * 1024,
  };
}

/// GET /api/ssc/private-library
function show(e) {
  return e.json(200, info(e.app, e.auth.id));
}

/// POST /api/ssc/private-library: the person turns it on. Once more changes
/// nothing, so a second device can ask too.
function start(e) {
  const userId = e.auth.id;
  e.app.runInTransaction((txApp) => {
    if (!allowed(txApp, userId)) {
      throw new ForbiddenError("Private libraries are not allowed here.", {
        private_library: new ValidationError("private_not_allowed", "Private libraries are not allowed here."),
      });
    }
    let org = of(txApp, userId);
    if (org && !org.getBool("deleted")) return;
    if (org) {
      // Closed by an older app, which takes it for an organization.
      org.set("deleted", false);
      org.set("updated_by", userId);
      txApp.save(org);
      return;
    }
    org = new Record(txApp.findCollectionByNameOrId("organizations"));
    org.set("name", NAME);
    org.set("personal", true);
    org.set("owner", userId);
    // The hooks make the creator the admin of both.
    org.set("updated_by", userId);
    txApp.save(org);
    const band = new Record(txApp.findCollectionByNameOrId("bands"));
    band.set("organization", org.id);
    band.set("name", NAME);
    band.set("kind", "other");
    band.set("version_policy", "all");
    band.set("leave_copies", "yes");
    band.set("share_notice", "no");
    band.set("updated_by", userId);
    txApp.save(band);
  });
  return e.json(200, info(e.app, userId));
}

/// DELETE /api/ssc/private-library: the person deletes it on the server.
function stop(e) {
  const org = of(e.app, e.auth.id);
  if (org) remove(e.app, org);
  return e.noContent(204);
}

/// Numbers for the operator's page; nothing about whose they are.
function numbers(app) {
  if (!ready(app)) return null;
  const list = all(app, "deleted = false");
  const storage = require(`${__hooks}/lib/storage.js`);
  return {
    ...settings(app),
    count: list.length,
    ending: list.filter((o) => o.getString("private_until") !== "").length,
    usedBytes: list.reduce((sum, o) => sum + storage.usage(app, o.id).used, 0),
  };
}

/// Deletes at once what is no longer allowed. Only the operator can, and
/// only with [confirm], so that a mistaken request does nothing.
function removeEnding(app, confirm) {
  if (confirm !== "delete") throw invalid("confirm", "confirm_missing", "Has to be confirmed.");
  const list = all(app, "private_until != ''");
  for (const org of list) remove(app, org);
  return list.length;
}

/// The library a record belongs to, or null.
function libraryOf(app, record) {
  const find = (collection, id) => {
    if (!id) return null;
    try {
      return app.findRecordById(collection, id);
    } catch (_) {
      return null;
    }
  };
  const name = record.collection().name;
  let org = null;
  if (name === "organizations") org = record;
  else {
    const has = (field) => !!record.collection().fields.getByName(field);
    let id = has("organization") ? record.getString("organization") : "";
    if (!id && has("band")) id = find("bands", record.getString("band"))?.getString("organization") || "";
    if (!id && has("song")) id = find("songs", record.getString("song"))?.getString("organization") || "";
    if (!id && has("version")) {
      const song = find("songs", find("song_versions", record.getString("version"))?.getString("song"));
      id = song?.getString("organization") || "";
    }
    org = find("organizations", id);
  }
  return org && org.getBool("personal") ? org : null;
}

/// A person's request to write [e.record]: refused in the 30 days, and
/// whatever would make a group of several people out of a library.
function checkWrite(e, action) {
  if (!(e.auth && e.auth.collection().name === "users") || !ready(e.app)) return;
  const org = libraryOf(e.app, e.record);
  if (!org) return;
  const name = e.record.collection().name;
  // Closing is how an older app deletes an account with it.
  if (name === "organizations" && action === "delete") return;
  if (org.getString("private_until") !== "") {
    throw new ForbiddenError("This private library can only be read any more.", {
      private_library: new ValidationError("private_ended", "This private library can only be read any more."),
    });
  }
  if (name === "bands" && action !== "update") refuse();
}

function refuse() {
  throw invalid("organization", "private_library", "A private library belongs to one person.");
}

/// Nobody else gets in, whichever way.
function checkMember(app, record) {
  if (record.getBool("deleted")) return;
  const org = libraryOf(app, record);
  if (org && record.getString("user") !== org.getString("owner")) refuse();
}

function checkInvite(app, record) {
  if (libraryOf(app, record)) refuse();
}

module.exports = {
  MODES, ready, settings, choose, refresh, refreshAll, sweep, show, start, stop, remove, of,
  numbers, removeEnding, checkWrite, checkMember, checkInvite,
};
