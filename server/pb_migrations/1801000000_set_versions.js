/// <reference path="../pb_data/types.d.ts" />

// Versions of a set and the capo of a version:
//
// - `song_versions.in_set`: made for an entry of a set, which names it in
//   `setlists.items`. Whoever may edit the group's sets may create and change
//   it, and it is never the group's default (pb_hooks/lib/versions.js).
// - `song_versions.capo`: the fret everyone starts with; who plays without
//   it changes that on their own device. 0 = none.
//
// Older apps never send these fields, and a field that is not sent is not
// changed.
migrate(
  (app) => {
    const versions = app.findCollectionByNameOrId("song_versions");
    versions.fields.add(new BoolField({ name: "in_set" }));
    versions.fields.add(new NumberField({ name: "capo", onlyInt: true, min: 0, max: 11 }));
    app.save(versions);
  },
  () => {
    throw new Error("1801000000_set_versions is not reversible; restore a backup.");
  },
);
