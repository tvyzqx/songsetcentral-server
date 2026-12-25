/// <reference path="../../pb_data/types.d.ts" />

// Sharing songs with groups (SongSetCentral, docs/KONZEPT.md section 4).
// PocketBase runs every hook handler in its own context, so handlers load
// this module with require().

function refuse(code, message) {
  throw new BadRequestError(message, { share_groups: new ValidationError(code, message) });
}

/// False before the migration that adds the shares (tests of older schemas).
function supported(app) {
  return !!app.findCollectionByNameOrId("songs").fields.getByName("all_groups");
}

/// Whether the user maintains the library of the organization.
function isManager(app, orgId, userId) {
  return (
    app.countRecords(
      "org_memberships",
      $dbx.hashExp({ organization: orgId, user: userId, deleted: false }),
      $dbx.in("role", "admin", "librarian"),
    ) > 0
  );
}

/// The groups of the organization the user leads.
function ledGroups(app, orgId, userId) {
  return app
    .findRecordsByFilter(
      "memberships",
      "user = {:user} && role = 'admin' && deleted = false && band.organization = {:org} && band.deleted = false",
      "",
      0,
      0,
      { user: userId, org: orgId },
    )
    .map((m) => m.getString("band"));
}

/// The first shares of a new song, from `share_groups` in the request: a list
/// of group IDs, or "all". They are created with the song (createShares), so
/// a song is never visible to more people than wanted, not even for a
/// moment. Without the field, a librarian's song goes to all groups and a
/// leader's to the groups they lead.
function prepareCreate(e) {
  if (!supported(e.app)) return;
  const isUser = e.auth && e.auth.collection().name === "users";
  // The fields themselves are the server's.
  e.record.set("groups", []);
  e.record.set("all_groups", false);
  const wanted = (e.requestInfo().body || {})["share_groups"];
  const orgId = e.record.getString("organization");
  const manager = !isUser || isManager(e.app, orgId, e.auth.id);
  if (wanted === undefined || wanted === null) {
    if (manager) e.record.set("all_groups", true);
    else e.record.set("groups", ledGroups(e.app, orgId, e.auth.id));
    return;
  }
  if (wanted === "all") {
    if (!manager) refuse("not_allowed", "Only librarians and admins share with all groups.");
    e.record.set("all_groups", true);
    return;
  }
  if (!Array.isArray(wanted) || wanted.some((id) => typeof id !== "string")) {
    refuse("invalid", 'share_groups must be a list of group IDs or "all".');
  }
  const ids = [...new Set(wanted)];
  if (ids.length === 0 && !manager) {
    refuse("required", "Choose at least one of your groups.");
  }
  const led = manager ? null : ledGroups(e.app, orgId, e.auth.id);
  for (const id of ids) {
    let band = null;
    try {
      band = e.app.findRecordById("bands", id);
    } catch (_) {
      band = null;
    }
    if (!band || band.getBool("deleted") || band.getString("organization") !== orgId) {
      refuse("invalid_group", "The group does not belong to the organization.");
    }
    if (led && !led.includes(id)) refuse("not_allowed", "You do not lead this group.");
  }
  e.record.set("groups", ids);
}

/// Creates the shares of a new song, in the transaction that saves it.
function createShares(app, song) {
  if (!supported(app)) return;
  const create = (band) => {
    const share = new Record(app.findCollectionByNameOrId("song_shares"));
    share.set("organization", song.getString("organization"));
    share.set("song", song.id);
    share.set("band", band);
    share.set("all_groups", band === "");
    share.set("updated_by", song.getString("updated_by"));
    app.save(share);
  };
  if (song.getBool("all_groups")) create("");
  for (const band of song.getStringSlice("groups")) create(band);
}

/// Takes the shares of a song over into the fields the access rules use.
/// The song gets a new revision, so people who see it (again) receive it
/// with their next pull; its last editor and content revision stay.
function apply(app, songId) {
  const song = app.findRecordById("songs", songId);
  const active = app.findRecordsByFilter(
    "song_shares",
    "song = {:song} && deleted = false",
    "",
    0,
    0,
    { song: songId },
  );
  const all = active.some((s) => s.getBool("all_groups"));
  const groups = active.map((s) => s.getString("band")).filter((b) => b !== "");
  const before = song.getStringSlice("groups");
  if (
    song.getBool("all_groups") === all &&
    before.length === groups.length &&
    groups.every((g) => before.includes(g))
  ) {
    return;
  }
  song.set("all_groups", all);
  song.set("groups", groups);
  app.saveNoValidate(song);
}

module.exports = { isManager, prepareCreate, createShares, apply };
