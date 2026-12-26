/// <reference path="../pb_data/types.d.ts" />

// What the server remembers about itself (pb_hooks/lib/state.js): the last
// backup copy, the last trial restore, the last mail, the mark that tells a
// restored database. No collection, so nobody reaches it through the API.
migrate((app) => {
  app
    .db()
    .newQuery(
      "CREATE TABLE ssc_state (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated TEXT NOT NULL)",
    )
    .execute();
});
