/// <reference path="../../pb_data/types.d.ts" />

// Limits on the number of records outside the storage limit (ADR-0070,
// issue #1619): the storage limit counts files only, so without these one
// member could fill the server's disk with songs, sets, reports or
// annotations. The limits are far above what a band needs; the operator
// changes them with environment variables.

/// What is limited, with the environment variable and the default.
const LIMITS = {
  songs: { env: "SSC_MAX_SONGS_PER_ORGANIZATION", max: 10000 },
  setlists: { env: "SSC_MAX_SETS_PER_BAND", max: 2000 },
  // Dates, rehearsals and polls each.
  events: { env: "SSC_MAX_DATES_PER_BAND", max: 5000 },
  rehearsals: { env: "SSC_MAX_DATES_PER_BAND", max: 5000 },
  polls: { env: "SSC_MAX_DATES_PER_BAND", max: 5000 },
  posts: { env: "SSC_MAX_DATES_PER_BAND", max: 5000 },
  // Recordings and links of one group for one song.
  song_media: { env: "SSC_MAX_MEDIA_PER_SONG", max: 100 },
  song_reports: { env: "SSC_MAX_OPEN_REPORTS_PER_MEMBER", max: 200 },
  annotations: { env: "SSC_MAX_ANNOTATIONS_PER_MEMBER", max: 5000 },
  // Personal PDFs of one person for one song (ADR-0083).
  personal_attachments: { env: "SSC_MAX_PERSONAL_PDFS_PER_SONG", max: 5 },
};

/// The limit of [collection]: the default, the number from its environment
/// variable, or `null` (no limit) with `0` or `off`. Throws on any other
/// value that is not a whole number.
function limit(collection) {
  const { env, max } = LIMITS[collection];
  const raw = ($os.getenv(env) || "").trim();
  if (raw === "") return max;
  if (raw === "0" || raw.toLowerCase() === "off") return null;
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new Error(`${env} must be a whole number, or 0 or "off" for no limit, not "${raw}".`);
  }
  return Number(raw);
}

/// Throws when one of the environment variables is invalid (at the start).
function checkConfiguration() {
  for (const collection of Object.keys(LIMITS)) limit(collection);
}

function count(app, sql, params) {
  const result = new DynamicModel({ n: 0 });
  app.db().newQuery(sql).bind(params).one(result);
  return Number(result.n);
}

/// The records that count against the limit of the new record of [e]:
///
/// - songs of its organization and sets of its band, with those in the
///   trash (purged ones are empty tombstones and do not count);
/// - the open reports of its author in its organization;
/// - the annotations of its user on songs of the song's organization;
/// - the personal PDFs of its user for its song that are not deleted
///   (ADR-0083): one in the trash does not take a place.
function existing(e, userId) {
  const record = e.record;
  // Not before the migration that adds the trash (tests of older schemas).
  const kept = record.collection().fields.getByName("purged") ? " AND purged = FALSE" : "";
  switch (record.collection().name) {
    case "songs":
      return count(
        e.app,
        "SELECT COUNT(*) AS n FROM songs WHERE organization = {:org}" + kept,
        { org: record.getString("organization") },
      );
    case "setlists":
    case "events":
    case "rehearsals":
    case "polls":
    case "posts":
      return count(
        e.app,
        "SELECT COUNT(*) AS n FROM " + record.collection().name + " WHERE band = {:band}" + kept,
        { band: record.getString("band") },
      );
    case "song_reports":
      return count(
        e.app,
        "SELECT COUNT(*) AS n FROM song_reports WHERE organization = {:org} " +
          "AND author = {:user} AND status = 'open'" + kept,
        { org: record.getString("organization"), user: userId },
      );
    case "annotations":
      return count(
        e.app,
        "SELECT COUNT(*) AS n FROM annotations a JOIN songs s ON s.id = a.song " +
          "WHERE a.user = {:user} AND s.organization = " +
          "(SELECT organization FROM songs WHERE id = {:song})",
        { user: userId, song: record.getString("song") },
      );
    case "song_media":
      return count(
        e.app,
        "SELECT COUNT(*) AS n FROM song_media WHERE band = {:band} AND song = {:song}" + kept,
        { band: record.getString("band"), song: record.getString("song") },
      );
    case "personal_attachments":
      return count(
        e.app,
        "SELECT COUNT(*) AS n FROM personal_attachments " +
          "WHERE user = {:user} AND song = {:song} AND deleted = FALSE AND purged = FALSE",
        { user: userId, song: record.getString("song") },
      );
  }
  return 0;
}

/// A new record of a user (superusers are not limited) is refused with
/// `record_limit_reached` when the limit of its collection is reached. Runs
/// in the write transaction of the insert (limits.pb.js), so parallel
/// requests cannot both pass it.
function checkCreate(e) {
  if (!(e.auth && e.auth.collection().name === "users")) return;
  const max = limit(e.record.collection().name);
  if (max === null) return;
  if (existing(e, e.auth.id) < max) return;
  throw new BadRequestError("The limit of records is reached.", {
    id: new ValidationError(
      "record_limit_reached",
      "The limit of records is reached. Delete what is no longer needed or ask the operator.",
    ),
  });
}

module.exports = { LIMITS, limit, checkConfiguration, checkCreate };
