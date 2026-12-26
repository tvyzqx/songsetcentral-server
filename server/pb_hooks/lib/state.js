/// <reference path="../../pb_data/types.d.ts" />

// Small facts the server keeps about itself (table ssc_state), as JSON under
// a name: `backup_copy`, `trial_restore`, `mail`, `mark`. Never contents of
// groups, never secrets: the operator's page shows them.

/// Whether the table is there: not before its migration, for example in the
/// backup before an update.
function ready(app) {
  try {
    app.db().newQuery("SELECT 1 FROM ssc_state LIMIT 1").execute();
    return true;
  } catch (_) {
    return false;
  }
}

/// The value under [key], or null. Also null before the migration.
function get(app, key) {
  const row = new DynamicModel({ value: "" });
  try {
    app.db().newQuery("SELECT value FROM ssc_state WHERE key = {:key}").bind({ key }).one(row);
    return JSON.parse(row.value);
  } catch (_) {
    return null;
  }
}

function set(app, key, value) {
  app
    .db()
    .newQuery(
      "INSERT INTO ssc_state (key, value, updated) VALUES ({:key}, {:value}, {:now}) " +
        "ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated = excluded.updated",
    )
    .bind({ key, value: JSON.stringify(value), now: new Date().toISOString() })
    .execute();
}

/// Like [set], but a full disk or a locked database is only logged: what is
/// noted here must never break what it is about.
function note(app, key, value) {
  try {
    set(app, key, value);
  } catch (err) {
    console.error(`The state "${key}" cannot be saved: ${err}`);
  }
}

module.exports = { ready, get, set, note };
