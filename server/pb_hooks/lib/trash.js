// Trash of ADR-0043. PocketBase runs every hook handler in its own context,
// so handlers load this module with require().

/// Days a deleted song, set or attachment can be restored.
const RETENTION_DAYS = 30;

/// Collections whose deleted records a user may purge at once by setting
/// `purged` (#866). A single deleted attachment can be purged too, so that
/// its file stops counting against the storage limit (ADR-0070 §3); the
/// update rules allow it to organization admins and librarians. Attachments
/// are also purged with their song. Personal PDFs (ADR-0083) are purged by
/// their owner the same way.
const PURGEABLE = ["songs", "setlists", "attachments", "personal_attachments", "song_versions",
  "events", "rehearsals", "polls", "posts", "song_media"];

/// Keeps `deleted_at` and `purged` consistent for a write request of a user:
/// `deleted_at` is taken from the client when the record is deleted (it may
/// have been deleted offline; not in the future, now if missing), cleared on
/// restore and otherwise kept. `purged` sent on a deleted song, set or
/// attachment (deleted before or with this request) deletes it permanently (#866): its
/// content is cleared like by the daily purge; the update rules allow it to
/// those who may delete the record. Otherwise clients cannot set `purged`,
/// and a purged record cannot be restored. Superusers (operators, tests) are
/// not changed. A purged song takes its attachments along (trash.pb.js).
function handleTrashRequest(e) {
  if (!(e.auth && e.auth.collection().name === "users")) return;
  const original = e.record.original();
  const isNew = e.record.isNew();
  const wasDeleted = !isNew && original.getBool("deleted");
  const wasPurged = !isNew && original.getBool("purged");
  const deleted = e.record.getBool("deleted");
  if (wasPurged && !deleted) {
    throw new BadRequestError("The record was purged from the trash.", {
      deleted: new ValidationError("purged", "The record was purged from the trash and cannot be restored."),
    });
  }
  const purging =
    !isNew &&
    !wasPurged &&
    deleted &&
    e.record.getBool("purged") &&
    PURGEABLE.includes(e.record.collection().name);
  e.record.set("purged", wasPurged || purging);
  if (wasDeleted && !deleted && require(`${__hooks}/lib/content_reports.js`).blocked(e.app, original)) {
    throw new ForbiddenError("The operator of the server has blocked this.", {
      deleted: new ValidationError("blocked", "The operator of the server has blocked this."),
    });
  }
  if (!deleted) {
    e.record.set("deleted_at", "");
  } else if (wasDeleted) {
    e.record.set("deleted_at", original.getString("deleted_at"));
  } else {
    const now = new DateTime();
    const sent = e.record.getDateTime("deleted_at");
    if (sent.isZero() || sent.after(now)) e.record.set("deleted_at", now);
  }
  if (purging) clearContent(e.record);
}

/// Clears what a purged record no longer keeps: the song text, the set
/// items and lineup (ADR-0061, ADR-0064), the attachment file.
function clearContent(record) {
  const name = record.collection().name;
  if (name === "songs") record.set("chordpro", "");
  if (name === "setlists") {
    record.set("items", []);
    record.set("lineup", []);
    record.set("lineup_contacts", []);
    record.set("lineup_custom", false);
  }
  if (["attachments", "personal_attachments", "song_media"].includes(name)) record.set("file", "");
  if (name === "song_media") record.set("url", "");
  if (["events", "rehearsals", "polls", "posts"].includes(name)) require(`${__hooks}/lib/calendar.js`).clear(record);
  if (name === "song_versions") require(`${__hooks}/lib/versions.js`).clear(record);
}

/// Purges records deleted more than [RETENTION_DAYS] ago: song text, set
/// items and attachment files are removed, the record stays as a tombstone
/// (`purged`) with a new revision, so devices still learn about it. Returns
/// the number of purged records.
function purgeTrash(app) {
  const cutoff = new DateTime().addDate(0, 0, -RETENTION_DAYS);
  let purged = 0;
  // Closed organizations first (ADR-0044): purged for good, with all their
  // records.
  const orgs = app.findRecordsByFilter(
    "organizations",
    "deleted = true && purged = false && deleted_at != '' && deleted_at < {:cutoff}",
    "",
    0,
    0,
    { cutoff: cutoff.string() },
  );
  for (const org of orgs) {
    require(`${__hooks}/lib/organizations.js`).purge(app, org);
    purged++;
  }
  // Bands next (ADR-0044): their sets carry the band's `deleted_at` and
  // are purged below.
  const bands = app.findRecordsByFilter(
    "bands",
    "deleted = true && purged = false && deleted_at != '' && deleted_at < {:cutoff}",
    "",
    0,
    0,
    { cutoff: cutoff.string() },
  );
  for (const band of bands) {
    require(`${__hooks}/lib/bands.js`).purge(app, band);
    purged++;
  }
  // Personal PDFs of people who left the organization (ADR-0083).
  purged += purgeLeftPersonal(app, cutoff);
  for (const name of ["attachments", "personal_attachments", "song_media", "setlists", "song_versions", "songs", "events", "rehearsals", "polls", "posts"]) {
    const records = app.findRecordsByFilter(
      name,
      "deleted = true && purged = false && deleted_at != '' && deleted_at < {:cutoff}",
      "",
      0,
      0,
      { cutoff: cutoff.string() },
    );
    for (const record of records) {
      // A song's attachments first, so they are counted here; saving the
      // purged song finds none left (trash.pb.js).
      if (name === "songs") {
        purged += purgeAttachmentsOf(app, record);
        purgeReportsOf(app, record);
        purged += require(`${__hooks}/lib/versions.js`).purgeOfSong(app, record.id);
      }
      record.set("purged", true);
      clearContent(record);
      app.runInTransaction((txApp) => txApp.save(record));
      purged++;
    }
  }
  purged += require(`${__hooks}/lib/versions.js`).purgeUnused(app, cutoff.string());
  return purged;
}

/// Attachments and personal PDFs (ADR-0083) of a purged song: a song's
/// deletion does not delete them on the server (the client keeps them with
/// the song, and brings them back with it), so they are purged with it.
function purgeAttachmentsOf(app, song) {
  let count = 0;
  for (const collection of ["attachments", "personal_attachments", "song_media"]) {
    const records = app.findRecordsByFilter(
      collection,
      "song = {:song} && purged = false",
      "",
      0,
      0,
      { song: song.id },
    );
    for (const record of records) {
      record.set("deleted", true);
      if (record.getString("deleted_at") === "") {
        record.set("deleted_at", song.getString("deleted_at"));
      }
      record.set("purged", true);
      record.set("file", "");
      if (collection === "song_media") record.set("url", "");
      app.runInTransaction((txApp) => txApp.save(record));
    }
    count += records.length;
  }
  return count;
}

/// Purges the personal PDFs (ADR-0083) of people who are no longer in
/// their organization and left it before [cutoff] (30 days ago): nobody
/// sees them any more, and they would keep using the organization's
/// storage. The time of leaving is the last change of the person's
/// organization membership, a soft-deleted tombstone; one who comes back
/// within the 30 days has an active membership again and keeps them.
/// Returns the number of purged records.
function purgeLeftPersonal(app, cutoff) {
  const records = app.findRecordsByFilter(
    "personal_attachments",
    "purged = false",
    "",
    0,
    0,
  );
  let count = 0;
  for (const record of records) {
    const user = record.getString("user");
    const org = record.getString("organization");
    const memberships = app.findRecordsByFilter(
      "org_memberships",
      "user = {:user} && organization = {:org}",
      "-updated",
      0,
      0,
      { user: user, org: org },
    );
    if (memberships.some((m) => !m.getBool("deleted"))) continue;
    const left = memberships.length > 0 ? memberships[0].getDateTime("updated") : null;
    if (left && !left.before(cutoff)) continue;
    record.set("deleted", true);
    if (record.getString("deleted_at") === "") {
      record.set("deleted_at", left ? left : new DateTime());
    }
    record.set("purged", true);
    record.set("file", "");
    app.runInTransaction((txApp) => txApp.save(record));
    count++;
  }
  return count;
}

/// Mistake reports of a purged song (ADR-0060): they stay as tombstones
/// (`deleted`, `purged`) without their text, location and screenshot, so
/// devices learn about them.
function purgeReportsOf(app, song) {
  const records = app.findRecordsByFilter(
    "song_reports",
    "song = {:song} && purged = false",
    "",
    0,
    0,
    { song: song.id },
  );
  for (const record of records) {
    record.set("deleted", true);
    record.set("purged", true);
    record.set("comment", "");
    record.set("resolution", "");
    record.set("location", null);
    record.set("screenshot", "");
    app.runInTransaction((txApp) => txApp.save(record));
  }
  return records.length;
}

/// Purges one deleted band or closed organization at once (operators,
/// ADR-0044). Returns the number of purged records (0 when it was purged
/// before).
function purgeNow(app, collection, id) {
  if (collection === "organizations") return purgeOrganizationNow(app, id);
  if (collection !== "bands") {
    throw new BadRequestError("Only bands and organizations can be purged at once.");
  }
  let band = null;
  try {
    band = app.findRecordById("bands", String(id || ""));
  } catch (_) {
    throw new NotFoundError("Unknown band.");
  }
  if (!band.getBool("deleted")) {
    throw new BadRequestError("Only deleted bands can be purged.");
  }
  if (band.getBool("purged")) return 0;
  require(`${__hooks}/lib/bands.js`).purge(app, band);
  let sets = 0;
  const records = app.findRecordsByFilter(
    "setlists",
    "band = {:band} && deleted = true && purged = false && deleted_at = {:at}",
    "",
    0,
    0,
    { band: band.id, at: band.getString("deleted_at") },
  );
  for (const record of records) {
    record.set("purged", true);
    record.set("items", []);
    app.runInTransaction((txApp) => txApp.save(record));
    sets++;
  }
  return 1 + sets;
}

function purgeOrganizationNow(app, id) {
  let org = null;
  try {
    org = app.findRecordById("organizations", String(id || ""));
  } catch (_) {
    throw new NotFoundError("Unknown organization.");
  }
  if (!org.getBool("deleted")) {
    throw new BadRequestError("Only closed organizations can be purged.");
  }
  if (org.getBool("purged")) return 0;
  require(`${__hooks}/lib/organizations.js`).purge(app, org);
  return 1;
}

module.exports = { RETENTION_DAYS, clearContent, handleTrashRequest, purgeTrash, purgeNow, purgeAttachmentsOf, purgeReportsOf };
