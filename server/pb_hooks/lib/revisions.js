/// <reference path="../../pb_data/types.d.ts" />

// Devices fetch "everything after the last revision I saw" (lib/sync.js). A
// backup that is put back takes the counter back too: devices would then
// skip every change until the counter has caught up, without a word. So the
// server notices that it runs on restored (or moved) data and gives every
// record a new revision far above all old ones; the devices fetch the records
// again and are in step.
//
// How it notices: a random mark is kept twice, in the database and in the key
// directory, which no backup contains. It changes at every start and after
// every backup, so a database that comes from a backup carries an old one.

const FILE = "data-mark.txt";
const KEY = "mark";
/// At least this much, and at least up to the seconds since 2020: that way a
/// second restore of the same backup lands above the first one, too.
const GAP = 1000000;
const EPOCH = 1577836800;

function keys() {
  return require(`${__hooks}/lib/keys.js`);
}

function state() {
  return require(`${__hooks}/lib/state.js`);
}

/// A new mark in both places.
function renew(app) {
  const mark = $security.randomString(24);
  try {
    keys().write(FILE, mark);
  } catch (err) {
    // Without the file nothing is noticed, as before; the server still runs.
    console.error(`The mark of the data cannot be saved in ${keys().dir()}: ${err}`);
    return;
  }
  state().set(app, KEY, mark);
}

/// At the start, after the migrations: whether the data came from a backup.
/// Returns true when the revisions were raised.
function start(app) {
  if (!state().ready(app)) return false; // Older schema (tests).
  const file = keys().read(FILE);
  const stored = state().get(app, KEY) || "";
  // No file: a new installation, or the first start of this version, or a
  // move to another computer. With users in the database and a mark in it, it
  // is a move.
  const restored = file !== stored && (file !== "" || stored !== "");
  let raised = false;
  if (restored && app.countRecords("users") > 0) {
    app.runInTransaction((txApp) => raise(txApp));
    console.log("The data come from a backup: all devices fetch them again.");
    app.logger().info("Restored data noticed, revisions raised");
    raised = true;
  }
  renew(app);
  return raised;
}

/// Right after the command `restore`: raised here, because the server that
/// starts next may be an older version that does not notice (rollback).
function restored(app) {
  if ($os.getenv("SSC_TRIAL")) return; // Only a trial (lib/trial.js).
  if (app.countRecords("users") > 0) app.runInTransaction((txApp) => raise(txApp));
  if (state().ready(app)) renew(app);
  else keys().remove(FILE);
}

/// Adds the same number to every revision, so their order stays.
function raise(app) {
  const row = new DynamicModel({ revision: 0 });
  app.db().newQuery("SELECT revision FROM ssc_sync WHERE id = 1").one(row);
  const add = Math.max(GAP, Math.floor(Date.now() / 1000) - EPOCH - Number(row.revision));
  for (const collection of app.findAllCollections()) {
    if (collection.type === "view") continue;
    for (const name of ["revision", "content_revision"]) {
      if (!collection.fields.getByName(name)) continue;
      app
        .db()
        .newQuery(`UPDATE {{${collection.name}}} SET [[${name}]] = [[${name}]] + {:add} WHERE [[${name}]] > 0`)
        .bind({ add })
        .execute();
    }
    if (collection.fields.getByName("field_revs")) {
      app
        .db()
        .newQuery(
          `UPDATE {{${collection.name}}} SET [[field_revs]] = (` +
            "SELECT COALESCE(json_group_object(j.key, j.value + {:add}), '{}') FROM json_each([[field_revs]]) j) " +
            "WHERE json_valid([[field_revs]]) AND json_type([[field_revs]]) = 'object'",
        )
        .bind({ add })
        .execute();
    }
  }
  app.db().newQuery("UPDATE ssc_sync SET revision = {:to} WHERE id = 1")
    .bind({ to: Number(row.revision) + add }).execute();
}

module.exports = { start, restored, renew, raise };
