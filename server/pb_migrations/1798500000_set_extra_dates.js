/// <reference path="../pb_data/types.d.ts" />

// Several dates for one set (ADR-0088, issue #1840): `gig_date` stays the
// first date of a set and `extra_dates` holds the further ones, a JSON array
// of PocketBase date strings (UTC). Written like the other fields of a set;
// no new rule. pb_hooks/lib/set_dates.js validates it.
migrate(
  (app) => {
    const setlists = app.findCollectionByNameOrId("setlists");
    setlists.fields.add(new JSONField({ name: "extra_dates", maxSize: 4000 }));
    app.save(setlists);
  },
  (app) => {
    const setlists = app.findCollectionByNameOrId("setlists");
    setlists.fields.removeByName("extra_dates");
    app.save(setlists);
  },
);
