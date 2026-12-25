/// <reference path="../pb_data/types.d.ts" />

// Librarians share songs with groups, so they see which groups the
// organization has (name and kind; not their members and sets).
migrate(
  (app) => {
    const bands = app.findCollectionByNameOrId("bands");
    const from = "@request.auth.acc_org_admin ~ organization";
    const i = bands.listRule.indexOf(from);
    if (i < 0) throw new Error(`Rule does not contain: ${from}`);
    // The first one only: closed organizations stay for admins.
    bands.listRule =
      bands.listRule.slice(0, i) +
      "@request.auth.acc_org_manage ~ organization" +
      bands.listRule.slice(i + from.length);
    bands.viewRule = bands.listRule;
    app.save(bands);
  },
  () => {
    throw new Error("1800300000_librarians_see_groups is not reversible; restore a backup.");
  },
);
