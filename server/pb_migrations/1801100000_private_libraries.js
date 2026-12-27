/// <reference path="../pb_data/types.d.ts" />

// Three switches (docs/MEINE-BIBLIOTHEK.md, docs/GLEICHE-LIEDER.md):
//
// - `bands.leave_copies`: whether people who leave the group may keep copies
//   of its songs. `bands.share_notice`: whether the app asks "May you share
//   this?" when a song is given to the group. Empty = by the kind of the
//   group, as with `version_policy`. The app acts on both; what is on a
//   device already is beyond the server's reach.
// - `organizations.private_libraries`: whether the organization allows its
//   members a private library, where the operator leaves it to them.
//
// A private library is an organization with exactly one person (`owner`,
// `personal`), so files, sets, trash and realtime work as everywhere, and
// nobody else has any right to it. `private_until` is set while nobody allows
// it any more: until then it can only be read (pb_hooks/lib/private.js).
//
// Older apps never send these fields, and a field that is not sent is not
// changed.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    const bands = app.findCollectionByNameOrId("bands");
    for (const name of ["leave_copies", "share_notice"]) {
      bands.fields.add(new SelectField({ name, maxSelect: 1, values: ["yes", "no"] }));
    }
    app.save(bands);

    const orgs = app.findCollectionByNameOrId("organizations");
    orgs.fields.add(new BoolField({ name: "private_libraries" }));
    orgs.fields.add(new BoolField({ name: "personal" }));
    orgs.fields.add(new RelationField({ name: "owner", collectionId: users.id, maxSelect: 1, cascadeDelete: false }));
    orgs.fields.add(new DateField({ name: "private_until" }));
    for (const rule of ["createRule", "updateRule"]) {
      for (const field of ["personal", "owner", "private_until"]) {
        orgs[rule] = `${orgs[rule]} && @request.body.${field}:isset = false`;
      }
    }
    // One per person, whatever two devices do at the same moment.
    orgs.addIndex("idx_organizations_owner", true, "owner", "owner != ''");
    app.save(orgs);
  },
  () => {
    throw new Error("1801100000_private_libraries is not reversible; restore a backup.");
  },
);
