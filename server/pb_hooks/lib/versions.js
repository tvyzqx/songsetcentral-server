/// <reference path="../../pb_data/types.d.ts" />

// Versions of a song in a group (SongSetCentral, docs/KONZEPT.md section
// 4a). The collection rules let members of the group in; who may do what
// with a version depends on its edit policy and is decided here, with a
// reason the app can show. PocketBase runs every hook handler in its own
// context, so handlers load this module with require().

/// The content of a version; `name` included.
const CONTENT = [
  "name",
  "song_key",
  "transpose",
  "tempo",
  "time_signature",
  "style",
  "sequence",
  "sequence_base",
  "notes",
  "chordpro",
  "score_file",
  "joined",
  "capo",
];
const HISTORY_KEEP = 20;

function isUser(e) {
  return !!(e.auth && e.auth.collection().name === "users");
}

function forbidden(code, message) {
  throw new ForbiddenError(message, { edit_policy: new ValidationError(code, message) });
}

/// Whether the user leads the group or administers its organization.
function isLeader(app, band, userId) {
  return (
    app.countRecords(
      "memberships",
      $dbx.hashExp({ band: band.id, user: userId, role: "admin", deleted: false }),
    ) > 0 ||
    app.countRecords(
      "org_memberships",
      $dbx.hashExp({
        organization: band.getString("organization"),
        user: userId,
        role: "admin",
        deleted: false,
      }),
    ) > 0
  );
}

/// The policy of new versions of the group. Without a choice it follows the
/// kind of group: everyone in a band, the leaders everywhere else.
function defaultPolicy(band) {
  return (
    band.getString("version_policy") || (band.getString("kind") === "band" ? "all" : "leaders")
  );
}

/// Who may edit the group's sets may also edit the versions made for them.
function editsSets(app, band, userId) {
  return require(`${__hooks}/lib/lineup.js`).editsSets(app, band, userId);
}

/// The person who may change the content of [version] at all: nobody while
/// it is locked, the leaders, or every member.
function requireEditor(app, version, band, userId) {
  const policy = version.getString("edit_policy");
  if (policy === "locked") forbidden("locked", "The version is locked.");
  if (version.getBool("in_set")) {
    if (!editsSets(app, band, userId)) {
      forbidden("set_editors_only", "Only who edits the group's sets changes this version.");
    }
    return;
  }
  if (policy !== "all" && !isLeader(app, band, userId)) {
    forbidden("leaders_only", "Only the group's leaders change this version.");
  }
}

function checkCreate(e) {
  const record = e.record;
  record.set("purged", false);
  record.set("field_revs", {});
  if (record.getString("score_file") !== "") {
    throw new BadRequestError("The score is uploaded after the version was created.", {
      score_file: new ValidationError("invalid", "Upload the score after creating the version."),
    });
  }
  if (!isUser(e)) return;
  const band = e.app.findRecordById("bands", record.getString("band"));
  const policy = defaultPolicy(band);
  const leader = isLeader(e.app, band, e.auth.id);
  const inSet = record.getBool("in_set");
  if (inSet) {
    if (!editsSets(e.app, band, e.auth.id)) {
      forbidden("set_editors_only", "Only who edits the group's sets creates versions for them.");
    }
  } else if (!leader && policy !== "all") {
    forbidden("leaders_only", "Only the group's leaders create versions.");
  }
  if (record.getBool("deleted")) {
    throw new BadRequestError("A new version cannot be deleted.");
  }
  if (inSet) record.set("edit_policy", "leaders");
  else if (!leader || record.getString("edit_policy") === "") record.set("edit_policy", policy);
  record.set("created_by", e.auth.id);
}

function checkUpdate(e) {
  const fields = require(`${__hooks}/lib/fields.js`);
  const record = e.record;
  const original = record.original();
  if (record.getString("score_file") !== original.getString("score_file")) {
    checkScoreFile(e.app, record);
  }
  if (!isUser(e)) return;
  record.set("in_set", original.getBool("in_set"));
  const userId = e.auth.id;
  const band = e.app.findRecordById("bands", record.getString("band"));
  // Deleting for good clears the content (trash.js).
  const purging = record.getBool("purged") && !original.getBool("purged");
  const content = purging ? [] : fields.changed(record, CONTENT);
  const policyChanged = record.getString("edit_policy") !== original.getString("edit_policy");
  const deletedChanged =
    record.getBool("deleted") !== original.getBool("deleted") ||
    record.getBool("purged") !== original.getBool("purged");
  const defaultChanged = record.getBool("is_default") !== original.getBool("is_default");
  if (policyChanged && !isLeader(e.app, band, userId)) {
    forbidden("leaders_only", "Only the group's leaders change who may edit.");
  }
  if (deletedChanged) {
    const may = original.getBool("in_set")
      ? editsSets(e.app, band, userId)
      : isLeader(e.app, band, userId);
    if (!may) {
      forbidden("leaders_only", "Only the group's leaders delete and restore versions.");
    }
    if (original.getString("edit_policy") === "locked") {
      forbidden("locked", "The version is locked.");
    }
    if (record.getBool("deleted")) record.set("is_default", false);
  }
  if (original.getBool("in_set")) {
    record.set("is_default", false);
  } else if (defaultChanged && !deletedChanged) {
    if (defaultPolicy(band) !== "all" && !isLeader(e.app, band, userId)) {
      forbidden("leaders_only", "Only the group's leaders choose the default version.");
    }
  }
  if (content.length > 0) {
    // Against the stored policy: unlocking and changing are two steps.
    requireEditor(e.app, original, band, userId);
    if (original.getBool("deleted")) {
      forbidden("deleted", "The version was deleted.");
    }
    fields.checkConflict(e, CONTENT);
  }
}

/// The score of a version must be one uploaded for it.
function checkScoreFile(app, version) {
  const id = version.getString("score_file");
  if (id === "") return;
  let file = null;
  try {
    file = app.findRecordById("version_files", id);
  } catch (_) {
    file = null;
  }
  if (!file || file.getString("version") !== version.id) {
    throw new BadRequestError("The score does not belong to this version.", {
      score_file: new ValidationError("invalid", "The score does not belong to this version."),
    });
  }
}

/// A file is uploaded by those who may change the version it is for.
function checkFileUpload(e) {
  e.record.set("deleted", false);
  e.record.set("purged", false);
  if (!isUser(e)) return;
  e.record.set("created_by", e.auth.id);
  const version = e.app.findRecordById("song_versions", e.record.getString("version"));
  const band = e.app.findRecordById("bands", version.getString("band"));
  requireEditor(e.app, version, band, e.auth.id);
}

/// The first version of a song in a group is its default.
function defaultOnCreate(app, record) {
  // The version of a set is played in that set, nowhere else.
  if (record.getBool("deleted") || record.getBool("in_set")) {
    record.set("is_default", false);
    return;
  }
  if (record.getBool("is_default")) return;
  // Text and notes joined are shown beside the song, not instead of it.
  if (record.getBool("joined")) return;
  // In a private library a version is one of the person's own, to choose.
  const band = app.findRecordById("bands", record.getString("band"));
  if (app.findRecordById("organizations", band.getString("organization")).getBool("personal")) return;
  const others = app.countRecords(
    "song_versions",
    $dbx.hashExp({
      band: record.getString("band"),
      song: record.getString("song"),
      joined: false,
      in_set: false,
      deleted: false,
    }),
  );
  record.set("is_default", others === 0);
}

/// Only one default per group and song: the others lose it.
function keepOneDefault(app, record) {
  if (!record.getBool("is_default") || record.getBool("deleted")) return;
  const others = app.findRecordsByFilter(
    "song_versions",
    "band = {:band} && song = {:song} && is_default = true && id != {:id}",
    "",
    0,
    0,
    { band: record.getString("band"), song: record.getString("song"), id: record.id },
  );
  for (const other of others) {
    other.set("is_default", false);
    app.save(other);
  }
}

/// Keeps the state of the version after a change of its content; the last
/// 20 states stay.
function addHistory(app, record) {
  const data = {};
  for (const f of CONTENT) {
    if (f === "transpose" || f === "tempo" || f === "capo") data[f] = record.getInt(f);
    else if (f === "joined") data[f] = record.getBool(f);
    else if (f === "sequence") {
      try {
        data[f] = JSON.parse(record.getString(f) || "null");
      } catch (_) {
        data[f] = null;
      }
    } else data[f] = record.getString(f);
  }
  const entry = new Record(app.findCollectionByNameOrId("song_version_history"));
  entry.set("version", record.id);
  entry.set("revision", record.getInt("revision"));
  entry.set("data", data);
  entry.set("changed_by", record.getString("updated_by"));
  app.save(entry);
  const old = app.findRecordsByFilter(
    "song_version_history",
    "version = {:version}",
    "-revision",
    1000,
    HISTORY_KEEP,
    { version: record.id },
  );
  for (const o of old) app.delete(o);
}

/// Clears what a purged version no longer keeps, with its history and its
/// files. The record stays as a tombstone.
function purgeContent(app, record) {
  for (const h of app.findRecordsByFilter(
    "song_version_history", "version = {:v}", "", 0, 0, { v: record.id },
  )) {
    app.delete(h);
  }
  for (const f of app.findRecordsByFilter(
    "version_files", "version = {:v}", "", 0, 0, { v: record.id },
  )) {
    app.delete(f);
  }
}

/// The versions of a purged song (its text and notes must not survive in
/// them).
function purgeOfSong(app, songId) {
  const records = app.findRecordsByFilter(
    "song_versions", "song = {:song} && purged = false", "", 0, 0, { song: songId },
  );
  for (const record of records) {
    record.set("deleted", true);
    if (record.getString("deleted_at") === "") record.set("deleted_at", new DateTime());
    record.set("purged", true);
    clear(record);
    app.runInTransaction((txApp) => txApp.save(record));
  }
  return records.length;
}

/// Versions of sets that no set names any more (the entry or the whole set is
/// gone for good) and nobody changed since [cutoff].
function purgeUnused(app, cutoff) {
  const records = app.findRecordsByFilter(
    "song_versions", "in_set = true && purged = false && updated < {:cutoff}", "", 0, 0, { cutoff },
  );
  let count = 0;
  for (const record of records) {
    const used = app.countRecords(
      "setlists",
      $dbx.exp("band = {:band} AND purged = FALSE AND instr(items, {:id}) > 0", {
        band: record.getString("band"), id: record.id,
      }),
    );
    if (used > 0) continue;
    record.set("deleted", true);
    if (record.getString("deleted_at") === "") record.set("deleted_at", new DateTime());
    record.set("purged", true);
    clear(record);
    app.runInTransaction((txApp) => txApp.save(record));
    count++;
  }
  return count;
}

function clear(record) {
  for (const f of ["chordpro", "notes", "score_file", "sequence_base"]) record.set(f, "");
  record.set("sequence", null);
}

/// Deletes files no version and no kept state points to any more; uploads of
/// the last day stay, their version may still be on its way.
function sweepFiles(app) {
  const cutoff = new DateTime().addDate(0, 0, -1).string();
  let count = 0;
  for (const file of app.findRecordsByFilter(
    "version_files", "created < {:cutoff}", "", 0, 0, { cutoff: cutoff },
  )) {
    const version = app.findRecordById("song_versions", file.getString("version"));
    if (version.getString("score_file") === file.id) continue;
    const used = app
      .findRecordsByFilter("song_version_history", "version = {:v}", "", 0, 0, { v: version.id })
      .some((h) => h.getString("data").includes(file.id));
    if (used) continue;
    app.delete(file);
    count++;
  }
  return count;
}

module.exports = {
  CONTENT,
  HISTORY_KEEP,
  defaultPolicy,
  isLeader,
  checkCreate,
  checkUpdate,
  checkFileUpload,
  defaultOnCreate,
  keepOneDefault,
  addHistory,
  purgeContent,
  purgeOfSong,
  purgeUnused,
  clear,
  sweepFiles,
};
