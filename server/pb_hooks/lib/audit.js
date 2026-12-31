/// <reference path="../../pb_data/types.d.ts" />

// The log for an organization's admins (collection audit_log): roles,
// invitations, people who come and go, what was deleted. Written in the
// transaction of the change. Names are kept as text, because the person may
// be gone; deleting an account blanks them (lib/accounts.js).
//
// Only what somebody asked for is logged, not what follows from it (closing a
// group deletes its sets): the request hooks note the person under the
// record, the save looks it up (audit.pb.js).

const DEFAULT_DAYS = 90;

function days() {
  const raw = ($os.getenv("SSC_AUDIT_DAYS") || "").trim();
  if (raw === "") return DEFAULT_DAYS;
  if (!/^(0|[1-9]\d*)$/.test(raw)) {
    throw new Error(`SSC_AUDIT_DAYS must be a whole number of at least 0, not "${raw}".`);
  }
  return Number(raw);
}

const storeKey = (record) => `sscActor:${record.collection().name}:${record.id}`;

/// Runs [next] with the person of the request noted for the record. An
/// operator (superuser) is noted as such.
function during(e, next) {
  if (e.record.isNew() && !e.record.id) {
    // PocketBase would make it while saving; the note needs it now.
    e.record.set("id", $security.randomStringByRegex(e.record.collection().fields.getByName("id").autogeneratePattern));
  }
  const key = storeKey(e.record);
  const user = e.auth && e.auth.collection().name === "users" ? e.auth.id : "";
  const operator = !!(e.auth && e.auth.collection().name === "_superusers");
  if (!user && !operator) return next();
  e.app.store().set(key, user || "operator");
  try {
    return next();
  } finally {
    e.app.store().remove(key);
  }
}

/// Who asked for the change of [record]: a user's id, "operator" or "".
function actorOf(app, record) {
  return String(app.store().get(storeKey(record)) || "");
}

function userName(app, id) {
  if (!id) return "";
  try {
    return app.findRecordById("users", id).getString("name");
  } catch (_) {
    return "";
  }
}

/// Adds an entry. [entry]: {organization, action, actor, person, band, details}.
function add(app, entry) {
  if (!entry.organization || days() === 0) return;
  let collection = null;
  try {
    collection = app.findCollectionByNameOrId("audit_log");
  } catch (_) {
    return; // Older schema (tests).
  }
  const record = new Record(collection);
  record.set("organization", entry.organization);
  record.set("action", entry.action);
  const operator = entry.actor === "operator";
  record.set("actor", operator ? "" : entry.actor || "");
  record.set("actor_name", operator ? "" : userName(app, entry.actor));
  record.set("person", entry.person || "");
  record.set("person_name", userName(app, entry.person));
  record.set("band_name", entry.band || "");
  record.set("details", { ...(entry.details || {}), ...(operator ? { operator: true } : {}) });
  app.save(record);
}

function bandOf(app, id) {
  try {
    return app.findRecordById("bands", id);
  } catch (_) {
    return null;
  }
}

/// What people call the record: the title of a song, the name of a set, …
function title(app, record) {
  const name = record.collection().name;
  if (name === "song_versions") {
    try {
      return `${app.findRecordById("songs", record.getString("song")).getString("title")}: ${record.getString("name")}`;
    } catch (_) {
      return record.getString("name");
    }
  }
  const field = ["songs", "events", "rehearsals", "polls", "posts"].includes(name) ? "title" : "name";
  return record.getString(field);
}

/// A saved change of something with a trash.
function trashed(app, record, before) {
  const actor = actorOf(app, record);
  if (!actor) return;
  const was = before.getBool("deleted");
  const is = record.getBool("deleted");
  const purged = record.getBool("purged") && !before.getBool("purged");
  const action = purged ? "purged" : is && !was ? "deleted" : !is && was ? "restored" : "";
  if (!action) return;
  const name = record.collection().name;
  let organization = "";
  let band = "";
  if (name === "bands") {
    organization = record.getString("organization");
    band = record.getString("name");
  } else if (name === "organizations") {
    organization = record.id;
  } else if (record.collection().fields.getByName("organization")) {
    organization = record.getString("organization");
  } else {
    const found = bandOf(app, record.getString("band"));
    if (!found) return;
    organization = found.getString("organization");
    band = found.getString("name");
  }
  add(app, {
    organization,
    actor,
    action,
    band,
    details: { kind: name, title: title(app, purged ? before : record).substring(0, 200) },
  });
}

/// A saved membership of an organization or a group; [before] is null for a
/// new one.
function membership(app, record, before) {
  const actor = actorOf(app, record);
  if (!actor) return;
  const inBand = record.collection().name === "memberships";
  const band = inBand ? bandOf(app, record.getString("band")) : null;
  const organization = inBand ? band && band.getString("organization") : record.getString("organization");
  if (!organization) return;
  const person = record.getString("user");
  const scope = inBand ? "group" : "organization";
  const was = before && !before.getBool("deleted");
  const is = !record.getBool("deleted");
  const role = record.getString("role");
  let action = "";
  const details = { scope };
  if (!was && is) {
    action = "member_added";
    details.role = role;
  } else if (was && !is) {
    action = actor === person ? "member_left" : "member_removed";
  } else if (is && before.getString("role") !== role) {
    action = "role_changed";
    details.from = before.getString("role");
    details.to = role;
  }
  if (action) add(app, { organization, actor, action, person, band: band ? band.getString("name") : "", details });
}

function groupCreated(app, record) {
  const actor = actorOf(app, record);
  if (!actor) return;
  add(app, {
    organization: record.getString("organization"), actor, action: "group_created", band: record.getString("name"),
  });
}

function invite(app, record, before) {
  const actor = actorOf(app, record);
  if (!actor || before.getBool("revoked") || !record.getBool("revoked")) return;
  const band = record.getString("band") ? bandOf(app, record.getString("band")) : null;
  add(app, {
    organization: record.getString("organization"),
    actor,
    action: "invite_revoked",
    band: band ? band.getString("name") : "",
    details: { uses: record.getInt("uses") },
  });
}

/// The name of an organization or a group, the rules of an organization, and
/// the switch for read keys.
function settings(app, record, before) {
  const actor = actorOf(app, record);
  if (!actor) return;
  const inBand = record.collection().name === "bands";
  const organization = inBand ? record.getString("organization") : record.id;
  if (record.getString("name") !== before.getString("name") && !record.getBool("purged")) {
    add(app, {
      organization, actor, action: "renamed",
      details: { kind: record.collection().name, from: before.getString("name"), to: record.getString("name") },
    });
  }
  if (!inBand) {
    for (const rule of ["copies", "private_libraries", "guest_sets", "storage_limit_mb"]) {
      if (!record.collection().fields.getByName(rule)) continue;
      const [from, to] = [before.getString(rule), record.getString(rule)];
      if (from !== to) add(app, { organization, actor, action: "rule_changed", details: { rule, from, to } });
    }
  }
  if (!inBand && record.getBool("read_keys") !== before.getBool("read_keys")) {
    add(app, { organization, actor, action: record.getBool("read_keys") ? "read_keys_on" : "read_keys_off" });
  }
}

/// An account is about to be deleted: its organizations learn that somebody
/// is gone, and its name leaves the log.
function accountDeleted(app, userId) {
  try {
    app.findCollectionByNameOrId("audit_log");
  } catch (_) {
    return;
  }
  for (const m of app.findRecordsByFilter(
    "org_memberships", "user = {:user} && deleted = false", "", 0, 0, { user: userId },
  )) {
    add(app, { organization: m.getString("organization"), action: "account_deleted" });
  }
  for (const field of ["actor", "person"]) {
    app.db().newQuery(`UPDATE audit_log SET ${field}_name = '' WHERE ${field} = {:user}`).bind({ user: userId }).execute();
  }
}

/// Every night: removes what is older than [days].
function sweep(app) {
  const cutoff = new Date(Date.now() - days() * 24 * 60 * 60 * 1000).toISOString().replace("T", " ");
  app.db().newQuery("DELETE FROM audit_log WHERE created < {:cutoff}").bind({ cutoff }).execute();
}

module.exports = { title, days, during, add, trashed, membership, groupCreated, invite, settings, accountDeleted, sweep };
