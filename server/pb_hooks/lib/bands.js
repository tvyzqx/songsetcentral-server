// Deleting and restoring bands (ADR-0044). PocketBase runs every hook
// handler in its own context, so handlers load this module with require().

/// What carries its own `deleted_at` and goes and comes with the band.
const TIMED = ["setlists", "events", "rehearsals", "polls", "posts"];

/// Soft-deletes what belongs to [band] when it is deleted: its sets (with
/// the band's `deleted_at`, so the trash and the restore find them), its
/// song versions and memberships, and revokes its open invitations.
/// Runs inside the transaction that saves the band, after its new revision,
/// so everything it changes gets a higher revision than the band.
function cascadeDelete(app, band) {
  const by = band.getString("updated_by");
  const at = band.getString("deleted_at");
  for (const collection of TIMED) {
    for (const record of active(app, collection, band.id)) {
      record.set("deleted", true);
      record.set("deleted_at", at);
      record.set("updated_by", by);
      app.save(record);
    }
  }
  for (const collection of ["song_versions", "song_media", "group_marks", "memberships"]) {
    for (const record of active(app, collection, band.id)) {
      record.set("deleted", true);
      record.set("updated_by", by);
      app.save(record);
    }
  }
  const invites = app.findRecordsByFilter(
    "invites",
    "band = {:band} && revoked = false",
    "",
    0,
    0,
    { band: band.id },
  );
  for (const invite of invites) {
    invite.set("revoked", true);
    app.save(invite);
  }
}

/// Restores what the deletion of [band] removed: the sets deleted with it
/// (same `deleted_at`, not purged), and the versions and memberships
/// deleted after the band's deletion revision [deletedRevision] (nothing
/// can change them while the band is deleted). Memberships of people who
/// left the organization meanwhile stay deleted. Invitations stay revoked.
function cascadeRestore(app, band, deletedRevision, deletedAt) {
  const by = band.getString("updated_by");
  for (const collection of TIMED) {
    const records = app.findRecordsByFilter(
      collection,
      "band = {:band} && deleted = true && purged = false && deleted_at = {:at}",
      "",
      0,
      0,
      { band: band.id, at: deletedAt },
    );
    for (const record of records) {
      record.set("deleted", false);
      record.set("deleted_at", "");
      record.set("updated_by", by);
      app.save(record);
    }
  }
  const members = require(`${__hooks}/lib/members.js`);
  for (const collection of ["song_versions", "song_media", "group_marks", "memberships"]) {
    const records = app.findRecordsByFilter(
      collection,
      "band = {:band} && deleted = true && revision > {:since}",
      "",
      0,
      0,
      { band: band.id, since: deletedRevision },
    );
    for (const record of records) {
      if (collection === "memberships" && !members.isOrgMember(app, record)) continue;
      record.set("deleted", false);
      record.set("updated_by", by);
      app.save(record);
    }
  }
}

/// Purges a band deleted more than the trash's retention ago (ADR-0043):
/// marks it purged and hard-deletes its memberships, versions and shares; its
/// sets carry the band's `deleted_at` and are purged by the trash itself.
function purge(app, band) {
  band.set("purged", true);
  app.runInTransaction((txApp) => {
    txApp.save(band);
    for (const collection of ["memberships", "song_versions", "song_shares", "event_replies", "poll_answers", "post_reads", "song_media", "group_marks", "stage_sessions", "guest_sets"]) {
      const records = txApp.findRecordsByFilter(
        collection,
        "band = {:band}",
        "",
        0,
        0,
        { band: band.id },
      );
      for (const record of records) txApp.delete(record);
    }
  });
}

function active(app, collection, bandId) {
  return app.findRecordsByFilter(
    collection,
    "band = {:band} && deleted = false",
    "",
    0,
    0,
    { band: bandId },
  );
}

module.exports = { cascadeDelete, cascadeRestore, purge };
