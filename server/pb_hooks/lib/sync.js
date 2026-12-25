// Shared helpers for the sync hooks (ADR-0004). PocketBase runs every hook
// handler in its own context, so handlers load this module with require().

/// Increments the server-wide revision counter and returns the new value.
/// Must run in the transaction that saves the record, so that revisions become
/// visible in increasing order (delta sync "all changes since revision X").
function nextRevision(app) {
  const row = new DynamicModel({ revision: 0 });
  app
    .db()
    .newQuery(
      "UPDATE ssc_sync SET revision = revision + 1 WHERE id = 1 RETURNING revision",
    )
    .one(row);
  return row.revision;
}

/// ID of the signed-in user of a request, or "" for superusers and guests.
function requestUserId(e) {
  return e.auth && e.auth.collection().name === "users" ? e.auth.id : "";
}

/// Handles a create or update request of a synced record: records the author
/// and runs the save in a transaction (see nextRevision).
/// A change of only the language version group, the language or the review
/// status of a song keeps the last editor (ADR-0053, ADR-0060): linking or
/// approving a band leader's own song does not take it from them (ADR-0023).
function handleWriteRequest(e) {
  const linkOnly =
    e.record.collection().name === "songs" &&
    !e.record.isNew() &&
    require(`${__hooks}/lib/songs.js`).isLinkOnlyRequest(e);
  if (!linkOnly) e.record.set("updated_by", requestUserId(e));
  e.app.runInTransaction((txApp) => {
    e.app = txApp;
    if (!e.record.isNew()) requireFresh(txApp, e.record);
    e.next();
  });
}

/// PocketBase reads the record before the hooks and writes all its fields.
/// If another request saved it in between, the checks were made against an
/// old state and the save would undo the other change: the client sends the
/// request again. Nothing can come in between here, inside the transaction.
function requireFresh(txApp, record) {
  const current = txApp.findRecordById(record.collection().name, record.id);
  if (current.getInt("revision") === record.original().getInt("revision")) return;
  throw new ApiError(409, "The record was changed at the same moment; send it again.", {
    revision: new ValidationError("stale", "Changed at the same moment; send it again."),
  });
}

module.exports = { nextRevision, requestUserId, handleWriteRequest };
