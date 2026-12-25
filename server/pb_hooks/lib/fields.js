/// <reference path="../../pb_data/types.d.ts" />

// Merging changes field by field (SongSetCentral). A client sends the
// revision its change is based on in `revision`, and only the fields it
// changed. Fields nobody else changed since then are taken; if one was
// changed meanwhile to another value, the whole request is refused with 409
// that names the fields, so nothing is overwritten silently. PocketBase runs
// every hook handler in its own context, so handlers load this module with
// require().

function same(record, original, field) {
  const value = (r) => {
    const type = r.collection().fields.getByName(field).type();
    return type === "relation" ? r.getStringSlice(field).join(",") : r.getString(field);
  };
  return value(record) === value(original);
}

/// The fields of [fields] a write changes.
function changed(record, fields) {
  const original = record.original();
  return fields.filter((f) => !same(record, original, f));
}

function revs(record) {
  try {
    const value = JSON.parse(record.getString("field_revs") || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (_) {
    return {};
  }
}

/// Refuses an update request that would overwrite a newer change, and one
/// without a base revision. Superusers are not checked.
function checkConflict(e, fields) {
  if (!(e.auth && e.auth.collection().name === "users")) return;
  // Deleting for good clears the content; there is nothing to merge.
  if (e.record.getBool("purged") && !e.record.original().getBool("purged")) return;
  const list = changed(e.record, fields);
  if (list.length === 0) return;
  const base = e.requestInfo().body["revision"];
  if (base === undefined || base === null || base === "") {
    throw new BadRequestError("Missing base revision.", {
      revision: new ValidationError("missing_base_revision", "Send the revision the change is based on."),
    });
  }
  if (e.record.original().getBool("deleted") && e.record.getBool("deleted")) {
    throw new ApiError(409, "The record was deleted on the server.", {
      deleted: new ValidationError("deleted", "The record was deleted on the server."),
    });
  }
  const known = revs(e.record.original());
  const conflicts = list.filter((f) => Number(known[f] || 0) > Number(base));
  if (conflicts.length === 0) return;
  const data = { revision: new ValidationError("conflict", "The record was changed on the server.") };
  for (const f of conflicts) {
    data[f] = new ValidationError("conflict", "Changed on the server.");
  }
  throw new ApiError(409, "The record was changed on the server.", data);
}

/// The checked fields of a collection, or null.
function checkedFields(record) {
  const name = record.collection().name;
  if (!record.collection().fields.getByName("field_revs")) return null;
  if (name === "setlists") return require(`${__hooks}/lib/set_dates.js`).CONTENT;
  const calendar = require(`${__hooks}/lib/calendar.js`).CONTENT;
  if (calendar[name]) return calendar[name];
  if (name === "song_versions") return require(`${__hooks}/lib/versions.js`).CONTENT;
  return null;
}

/// Notes the record's new revision for the fields a save changes; called by
/// sync.pb.js right after it set the revision. Clients cannot write
/// `field_revs` (hidden fields are ignored for them).
function stamp(record) {
  const fields = checkedFields(record);
  if (fields === null) return;
  const revision = record.getInt("revision");
  const value = record.isNew() ? {} : revs(record.original());
  for (const f of record.isNew() ? fields : changed(record, fields)) value[f] = revision;
  record.set("field_revs", value);
}

module.exports = { changed, checkConflict, stamp };
