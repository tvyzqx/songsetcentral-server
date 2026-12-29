/// <reference path="../pb_data/types.d.ts" />

// Whether members may copy the songs of their groups into their own library,
// for a whole organization: `yes`, `no`, or empty for "each group decides"
// (`bands.leave_copies`). Counts only where the operator leaves it to the
// organizations (pb_hooks/lib/copies.js). The app acts on it; what is on a
// device already is beyond the server's reach.
migrate((app) => {
  const orgs = app.findCollectionByNameOrId("organizations");
  orgs.fields.add(new SelectField({ name: "copies", maxSelect: 1, values: ["yes", "no"] }));
  app.save(orgs);
});
