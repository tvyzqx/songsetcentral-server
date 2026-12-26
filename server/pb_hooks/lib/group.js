/// <reference path="../../pb_data/types.d.ts" />

// Working together in a group (migration 1800600000_group_work.js): board,
// recordings and links, marks of the leaders, who plays what, and turning
// pages together. The collection rules let the group in; what they cannot
// say is here. PocketBase runs every hook handler in its own context, so
// handlers load this module with require().

const MAX_CAST = 300;

function refuse(field, code, message) {
  throw new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

function isUser(e) {
  return !!(e.auth && e.auth.collection().name === "users");
}

/// Apps clear a field with an empty text.
function json(record, field) {
  try {
    const value = JSON.parse(record.getString(field) || "null");
    return value === "" ? null : value;
  } catch (_) {
    return null;
  }
}

// ---- Board ----

function checkPost(e) {
  const record = e.record;
  if (!isUser(e)) return;
  if (record.isNew()) {
    record.set("created_by", e.auth.id);
    if (record.getString("posted_at") === "") record.set("posted_at", new DateTime());
  } else {
    record.set("posted_at", record.original().getString("posted_at"));
  }
}

// ---- Who plays what ----

/// `cast` of a date or a set: a list of {id, user, name, part, away}. Whoever
/// is named by their account must be in the organization; people without one
/// are just a name. With a set, everyone who plays is also in its `lineup`,
/// which gives substitutes the set (lib/lineup.js).
function checkCast(e) {
  const record = e.record;
  const before = record.isNew() ? null : json(record.original(), "cast");
  const value = json(record, "cast");
  if (JSON.stringify(value) === JSON.stringify(before)) return;
  if (value === null) {
    if (record.isNew()) return;
  } else if (!Array.isArray(value) || value.length > MAX_CAST) {
    refuse("cast", "invalid", "The lineup is not valid.");
  }
  const list = value || [];
  const known = {};
  for (const c of before || []) if (c && c.user) known[c.user] = true;
  const org = e.app.findRecordById("bands", record.getString("band")).getString("organization");
  for (const c of list) {
    if (!c || typeof c !== "object" || Array.isArray(c)) refuse("cast", "invalid", "The lineup is not valid.");
    for (const f of ["id", "user", "name", "part"]) {
      if (c[f] !== undefined && (typeof c[f] !== "string" || c[f].length > 200)) {
        refuse("cast", "invalid", "The lineup is not valid.");
      }
    }
    if (c.user && !known[c.user] && !inOrganization(e.app, org, c.user)) {
      refuse("cast", "not_in_organization", "Only people of the organization can be in the lineup.");
    }
  }
  if (record.collection().name !== "setlists") return;
  const lineup = [
    ...new Set(list.filter((c) => c.user && !c.away && inOrganization(e.app, org, c.user)).map((c) => c.user)),
  ];
  record.set("lineup_custom", list.length > 0);
  record.set("lineup", lineup);
}

function inOrganization(app, org, user) {
  return (
    app.countRecords(
      "org_memberships", $dbx.hashExp({ organization: org, user: user, deleted: false }),
    ) > 0
  );
}

/// The timetable of a rehearsal.
function checkPlan(record) {
  const value = json(record, "plan");
  if (value !== null && (typeof value !== "object" || Array.isArray(value))) {
    refuse("plan", "invalid", "The timetable is not valid.");
  }
}

// ---- Recordings and links ----

/// Who may create versions may add to a song: everyone in a band, the leaders
/// everywhere else.
function checkMediaCreate(e) {
  const record = e.record;
  const files = uploaded(e);
  const audio = record.getString("kind") === "audio";
  if (audio !== files.length > 0) refuse("file", "invalid", "A recording needs a file, a link has none.");
  if (audio) {
    record.set("url", "");
    for (const file of files) refuseVideo(e, file);
  } else if (!isWebAddress(record.getString("url"))) {
    refuse("url", "invalid", "Not a web address.");
  }
  if (!isUser(e)) return;
  const versions = require(`${__hooks}/lib/versions.js`);
  const band = e.app.findRecordById("bands", record.getString("band"));
  if (!versions.isLeader(e.app, band, e.auth.id) && versions.defaultPolicy(band) !== "all") {
    forbidden();
  }
  if (record.getBool("deleted")) refuse("deleted", "invalid", "A new record cannot be deleted.");
  record.set("created_by", e.auth.id);
}

/// Only the name can change; that, and deleting, is for the one who added it
/// and for the leaders.
function checkMediaUpdate(e) {
  if (!isUser(e)) return;
  const record = e.record;
  const original = record.original();
  const purging = record.getBool("purged") && !original.getBool("purged");
  for (const f of ["kind", "url", "sha256"]) record.set(f, original.getString(f));
  record.set("size_bytes", original.getInt("size_bytes"));
  if (!purging && record.getString("file") !== original.getString("file")) {
    refuse("file", "immutable", "Recordings cannot be replaced; add a new one.");
  }
  if (original.getString("created_by") === e.auth.id) return;
  const band = e.app.findRecordById("bands", record.getString("band"));
  if (!require(`${__hooks}/lib/versions.js`).isLeader(e.app, band, e.auth.id)) forbidden();
}

function forbidden() {
  throw new ForbiddenError("Only the group's leaders do that.", {
    band: new ValidationError("leaders_only", "Only the group's leaders do that."),
  });
}

function uploaded(e) {
  try {
    return e.findUploadedFiles("file") || [];
  } catch (_) {
    return [];
  }
}

/// Recordings of phones often are MP4 or WebM, which PocketBase takes for a
/// video. Those with a picture track are refused: the storage is for music.
function refuseVideo(e, file) {
  if (Number(file.size) > e.record.collection().fields.getByName("file").maxSize) return;
  const reader = file.reader.open();
  let content = "";
  try {
    content = toString(reader, 30 * 1024 * 1024);
  } finally {
    reader.close();
  }
  if (/hdlr[\s\S]{8}vide/.test(content) || /V_(VP8|VP9|AV1|MPEG)/.test(content.substring(0, 65536))) {
    refuse("file", "video", "Videos are not stored; add a link instead.");
  }
}

function isWebAddress(value) {
  return value.length <= 2000 && /^https?:\/\/[^\s"'<>\\@/]+([/?#][^\s"'<>\\]*)?$/.test(value);
}

// ---- Turning pages together ----

function checkStage(e) {
  const place = json(e.record, "place");
  if (place !== null && (typeof place !== "object" || Array.isArray(place))) {
    refuse("place", "invalid", "The place is not valid.");
  }
  if (isUser(e)) e.record.set("leader", e.auth.id);
}

module.exports = {
  checkPost,
  checkCast,
  checkPlan,
  checkMediaCreate,
  checkMediaUpdate,
  checkStage,
  isWebAddress,
};
