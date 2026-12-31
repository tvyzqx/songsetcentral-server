/// <reference path="../pb_data/types.d.ts" />

// The proof of an agreement to the terms (pb_hooks/lib/legal.js): besides who,
// which version and when also how, and the wording itself.
//
// - `terms_versions`: every wording somebody has agreed to, as it was. The
//   operator's own text, so it stays when an account goes. When the terms are
//   only an address, its content is not known: then just the address.
// - `terms_acceptances.way`: in the app, or on the page behind the link in the
//   mail that confirms the address.
//
// No rules: only the routes work with them.
migrate(
  (app) => {
    app.save(new Collection({
      type: "base",
      name: "terms_versions",
      fields: [
        {
          name: "id", type: "text", primaryKey: true, required: true, system: true, min: 36, max: 36,
          pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
          autogeneratePattern: "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
        },
        { name: "version", type: "text", required: true, max: 64 },
        { name: "de", type: "text", max: 40000 },
        { name: "en", type: "text", max: 40000 },
        { name: "url", type: "text", max: 500 },
        { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      ],
      indexes: ["CREATE UNIQUE INDEX idx_terms_versions ON terms_versions (version)"],
    }));
    const acceptances = app.findCollectionByNameOrId("terms_acceptances");
    acceptances.fields.add(new Field({ name: "way", type: "select", maxSelect: 1, values: ["app", "email"] }));
    app.save(acceptances);
  },
  () => {
    throw new Error("1801600000_terms_wording is not reversible; restore a backup.");
  },
);
