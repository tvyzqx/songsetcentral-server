/// <reference path="../../pb_data/types.d.ts" />

// Storage limit per organization (ADR-0070). PocketBase runs every hook
// handler in its own context, so handlers load this module with require().

/// The organization's files that are still on the disk (ADR-0070 §3):
/// attachments, PDFs and images for `{image}` (#1227), personal PDFs
/// (ADR-0083), and the screenshots
/// of mistake reports (#1619); live ones, deleted ones in the trash and those
/// of deleted songs.
/// `used` is all of them, `live` those of songs in the library.
function usage(app, orgId) {
  const sum = (table, file, size) => {
    const result = new DynamicModel({ used: 0, live: 0 });
    app
      .db()
      .newQuery(
        `SELECT COALESCE(SUM(a.${size}), 0) AS used, ` +
          "COALESCE(SUM(CASE WHEN a.deleted = FALSE AND COALESCE(s.deleted, FALSE) = FALSE " +
          `THEN a.${size} ELSE 0 END), 0) AS live ` +
          `FROM ${table} a LEFT JOIN songs s ON s.id = a.song ` +
          `WHERE a.organization = {:org} AND a.purged = FALSE AND a.${file} != ''`,
      )
      .bind({ org: orgId })
      .one(result);
    return { used: Number(result.used), live: Number(result.live) };
  };
  const attachments = sum("attachments", "file", "size_bytes");
  // Personal PDFs count too (ADR-0083), not before their migration.
  const personal = hasCollection(app, "personal_attachments")
    ? sum("personal_attachments", "file", "size_bytes")
    : { used: 0, live: 0 };
  // Not before the migration that adds their size (tests of older schemas).
  const sized = app.findCollectionByNameOrId("song_reports").fields.getByName("screenshot_bytes");
  const screenshots = sized
    ? sum("song_reports", "screenshot", "screenshot_bytes")
    : { used: 0, live: 0 };
  const versions = hasCollection(app, "version_files")
    ? sum("version_files", "file", "size_bytes")
    : { used: 0, live: 0 };
  const media = hasCollection(app, "song_media")
    ? sum("song_media", "file", "size_bytes")
    : { used: 0, live: 0 };
  return {
    used: attachments.used + personal.used + screenshots.used + versions.used + media.used,
    live: attachments.live + personal.live + screenshots.live + versions.live + media.live,
  };
}

/// The limit of the organization in bytes, or null for none: its own
/// (`storage_limit_mb`, set by the operator in the admin UI), else the
/// server's.
function limitBytes(app, orgId) {
  try {
    const org = app.findRecordById("organizations", orgId);
    const own = org.getInt("storage_limit_mb");
    if (own > 0) return own * 1024 * 1024;
    // A private library: what the operator gives each person.
    if (org.getBool("personal")) {
      return require(`${__hooks}/lib/private.js`).settings(app).limitMb * 1024 * 1024;
    }
  } catch (_) {
    // Unknown organization: the server's limit.
  }
  return operations().orgStorageLimitBytes();
}

function hasCollection(app, name) {
  try {
    app.findCollectionByNameOrId(name);
    return true;
  } catch (_) {
    return false;
  }
}

/// The personal PDFs of [userId] in [orgId] that are still on the disk
/// (ADR-0083): live ones and those in the trash, as for the organization.
function personalUsage(app, orgId, userId) {
  const result = new DynamicModel({ used: 0 });
  app
    .db()
    .newQuery(
      "SELECT COALESCE(SUM(size_bytes), 0) AS used FROM personal_attachments " +
        "WHERE organization = {:org} AND user = {:user} AND purged = FALSE AND file != ''",
    )
    .bind({ org: orgId, user: userId })
    .one(result);
  return Number(result.used);
}

/// The files uploaded with the request for [field]; none when there are none.
function uploadedFiles(e, field) {
  try {
    return e.findUploadedFiles(field) || [];
  } catch (_) {
    return [];
  }
}

/// A new attachment or personal PDF (ADR-0070 §4, §5, ADR-0083):
/// `size_bytes` is set from the uploaded file, whatever the client sent. For
/// users (superusers are not limited), the upload is refused with
/// `storage_limit_reached` on `file` when it does not fit into the
/// organization's storage limit any more; a personal PDF also with
/// `personal_storage_limit_reached` when it does not fit into its owner's
/// limit in the organization. Runs in the write
/// transaction of the insert (storage.pb.js), so the sum here and the insert
/// cannot interleave with another upload; the file is only written with the
/// insert, so a refused upload leaves none behind.
function checkUpload(e) {
  const files = uploadedFiles(e, "file");
  let size = 0;
  for (const file of files) size += Number(file.size);
  e.record.set("size_bytes", size);
  if (!(e.auth && e.auth.collection().name === "users")) return;
  if (size === 0) return;
  // A file over the maximum size gets PocketBase's own validation error.
  const maxSize = e.record.collection().fields.getByName("file").maxSize;
  if (maxSize > 0 && size > maxSize) return;
  const orgId = e.record.getString("organization");
  if (e.record.collection().name === "personal_attachments") {
    // The person's own limit first (ADR-0083): it is the one they can act on.
    const personal = operations().personalStorageLimitBytes();
    if (personal !== null && personalUsage(e.app, orgId, e.auth.id) + size > personal) {
      throw new BadRequestError("Your storage for personal PDFs is full.", {
        file: new ValidationError(
          "personal_storage_limit_reached",
          "Your storage for personal PDFs in this organization is full. Delete some of them or purge them from the trash.",
        ),
      });
    }
  }
  const limit = limitBytes(e.app, orgId);
  if (limit === null) return;
  const { used } = usage(e.app, orgId);
  if (used + size > limit) {
    throw new BadRequestError("The organization's storage is full.", {
      file: new ValidationError(
        "storage_limit_reached",
        "The organization's storage is full. Purge deleted files from the trash or ask the operator.",
      ),
    });
  }
}

function operations() {
  return require(`${__hooks}/lib/operations.js`);
}

/// Whether [userId] may upload PDFs in [orgId] (ADR-0023): an organization
/// admin or librarian, or the leader of one of its bands.
function mayUpload(app, orgId, userId) {
  if (
    app.countRecords(
      "org_memberships",
      $dbx.hashExp({ organization: orgId, user: userId, deleted: false }),
      $dbx.in("role", "admin", "librarian"),
    ) > 0
  ) {
    return true;
  }
  const result = new DynamicModel({ n: 0 });
  app
    .db()
    .newQuery(
      "SELECT COUNT(*) AS n FROM memberships m JOIN bands b ON b.id = m.band " +
        "WHERE m.user = {:user} AND m.deleted = FALSE AND m.role = 'admin' " +
        "AND b.organization = {:org} AND b.deleted = FALSE",
    )
    .bind({ user: userId, org: orgId })
    .one(result);
  if (Number(result.n) === 0) return false;
  // A band leader is a band member only while in the organization.
  return (
    app.countRecords(
      "org_memberships",
      $dbx.hashExp({ organization: orgId, user: userId, deleted: false }),
    ) > 0
  );
}

/// GET /api/ssc/organizations/{id}/storage (ADR-0070 §6): the storage
/// the organization uses and its limit, for those who may upload PDFs in it.
/// Everyone else gets 404, as if it did not exist; so does a closed
/// organization, where nobody uploads.
function storage(e) {
  const orgId = e.request.pathValue("id");
  let org = null;
  try {
    org = e.app.findRecordById("organizations", orgId);
  } catch (_) {
    org = null;
  }
  if (!org || org.getBool("deleted") || !mayUpload(e.app, orgId, e.auth.id)) {
    throw new NotFoundError("The requested resource wasn't found.");
  }
  const { used, live } = usage(e.app, orgId);
  return e.json(200, {
    used_bytes: used,
    limit_bytes: limitBytes(e.app, orgId),
    live_bytes: live,
    trash_bytes: used - live,
  });
}

/// GET /api/ssc/organizations/{id}/storage/groups: what every group uses, for
/// the organization's admins. A song shared with two groups counts for both,
/// so the groups can add up to more than the total. Everyone else gets 404.
function storageOfGroups(e) {
  const orgId = e.request.pathValue("id");
  const admin = e.app.countRecords(
    "org_memberships", $dbx.hashExp({ organization: orgId, user: e.auth.id, role: "admin", deleted: false }),
  ) > 0;
  let org = null;
  try {
    org = e.app.findRecordById("organizations", orgId);
  } catch (_) {
    org = null;
  }
  if (!admin || !org || org.getBool("deleted")) throw new NotFoundError("The requested resource wasn't found.");
  const sum = (sql, bind) => {
    const row = new DynamicModel({ bytes: 0, n: 0 });
    e.app.db().newQuery(sql).bind({ org: orgId, ...(bind || {}) }).one(row);
    return { bytes: Number(row.bytes), n: Number(row.n) };
  };
  // Files of songs: scores, and recordings where the server has them.
  const kinds = ["attachments", "song_media"].filter((name) => hasCollection(e.app, name));
  const stored = kinds.map((name) => `SELECT song, size_bytes FROM ${name} WHERE deleted = FALSE AND file != ''`).join(" UNION ALL ");
  const files = "SELECT COALESCE(SUM(a.size_bytes), 0) AS bytes, COUNT(DISTINCT s.id) AS n FROM songs s " +
    `LEFT JOIN (${stored}) a ON a.song = s.id ` +
    "WHERE s.organization = {:org} AND s.deleted = FALSE AND ";
  const versions = "SELECT COALESCE(SUM(f.size_bytes), 0) AS bytes, COUNT(*) AS n FROM version_files f " +
    "JOIN song_versions v ON v.id = f.version WHERE f.organization = {:org} AND v.band = {:band}";
  const groups = e.app
    .findRecordsByFilter("bands", "organization = {:org} && deleted = false", "name", 0, 0, { org: orgId })
    .map((band) => {
      const own = sum(files + "s.all_groups = FALSE AND EXISTS (SELECT 1 FROM json_each(s.groups) g WHERE g.value = {:band})", { band: band.id });
      const extra = sum(versions, { band: band.id });
      return { id: band.id, name: band.getString("name"), songs: own.n, song_bytes: own.bytes, version_bytes: extra.bytes };
    });
  const all = sum(files + "s.all_groups = TRUE");
  const none = sum(files + "s.all_groups = FALSE AND s.groups IN ('', '[]')");
  const personal = sum(
    "SELECT COALESCE(SUM(size_bytes), 0) AS bytes, COUNT(*) AS n FROM personal_attachments " +
      "WHERE organization = {:org} AND purged = FALSE AND file != ''",
  );
  const { used, live } = usage(e.app, orgId);
  return e.json(200, {
    used_bytes: used,
    limit_bytes: limitBytes(e.app, orgId),
    trash_bytes: used - live,
    all_groups: { songs: all.n, song_bytes: all.bytes },
    no_group: { songs: none.n, song_bytes: none.bytes },
    personal_bytes: personal.bytes,
    groups,
  });
}

/// GET /api/ssc/organizations/{id}/personal-storage (ADR-0083): the
/// storage the caller's personal PDFs use in the organization and the limit
/// per person, for every member of the organization (substitutes included).
/// Everyone else gets 404, as does a closed organization.
function personalStorage(e) {
  const orgId = e.request.pathValue("id");
  let org = null;
  try {
    org = e.app.findRecordById("organizations", orgId);
  } catch (_) {
    org = null;
  }
  const member =
    org &&
    !org.getBool("deleted") &&
    e.app.countRecords(
      "org_memberships",
      $dbx.hashExp({ organization: orgId, user: e.auth.id, deleted: false }),
    ) > 0;
  if (!member) throw new NotFoundError("The requested resource wasn't found.");
  return e.json(200, {
    used_bytes: personalUsage(e.app, orgId, e.auth.id),
    limit_bytes: operations().personalStorageLimitBytes(),
  });
}

/// The screenshot of a mistake report (ADR-0070 §2, §3; #1619):
/// `screenshot_bytes` is set from the uploaded file, whatever the client
/// sent. For users, a screenshot is left out instead of refusing the report
/// when it is over the maximum size (300 KB; apps from before the limit
/// scale screenshots to 1 MB only) or does not fit into the organization's
/// storage limit any more: reporting must not fail on the screenshot. Runs
/// in the write transaction of the save (song_reports.pb.js).
function checkScreenshot(e) {
  const isUser = e.auth && e.auth.collection().name === "users";
  const original = e.record.isNew() ? null : e.record.original();
  const before = original ? original.getString("screenshot") : "";
  const bytesBefore = original ? original.getInt("screenshot_bytes") : 0;
  const files = uploadedFiles(e, "screenshot");
  // No new file, or a replacement (refused by song_reports.pb.js).
  if (files.length === 0 || before !== "") {
    if (isUser || files.length > 0) e.record.set("screenshot_bytes", bytesBefore);
    return;
  }
  let size = 0;
  for (const file of files) size += Number(file.size);
  e.record.set("screenshot_bytes", size);
  if (!isUser) return;
  const leaveOut = () => {
    e.record.set("screenshot", "");
    e.record.set("screenshot_bytes", 0);
  };
  const maxSize = e.record.collection().fields.getByName("screenshot").maxSize;
  if (maxSize > 0 && files.some((f) => Number(f.size) > maxSize)) return leaveOut();
  const limit = require(`${__hooks}/lib/operations.js`).orgStorageLimitBytes();
  if (limit === null) return;
  const { used } = usage(e.app, e.record.getString("organization"));
  if (used + size > limit) leaveOut();
}

module.exports = {
  usage,
  limitBytes,
  personalUsage,
  checkUpload,
  mayUpload,
  storage,
  storageOfGroups,
  personalStorage,
  checkScreenshot,
};
