/// <reference path="../pb_data/types.d.ts" />

// A set can be archived: it leaves the lists of the whole group but stays as
// it is. Written like the other fields of a set, so whoever may change the
// set may archive it; no new rule. Pinning a set is a matter of one person
// and never reaches the server.
migrate(
  (app) => {
    const setlists = app.findCollectionByNameOrId("setlists");
    setlists.fields.add(new BoolField({ name: "archived" }));
    app.save(setlists);
  },
  () => {
    throw new Error("1800400000_archived_sets is not reversible; restore a backup.");
  },
);
