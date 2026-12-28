/// <reference path="../pb_data/types.d.ts" />

// Singing along without the app (docs/PARTY-MODUS.md).
//
// - `guest_sets`: a set that a group shows to guests for some hours, one per
//   group, with the texts as they are played. No rules: only
//   lib/guest_sets.js works with it. The secret of the address is kept as a
//   hash. The record goes with the end of the release, so the copy of the
//   texts does too.
// - `organizations.guest_sets`: whether the organization allows it, where the
//   operator leaves it to them.
migrate(
  (app) => {
    const find = (name) => app.findCollectionByNameOrId(name);
    const relation = (name, collection) => ({
      name, type: "relation", collectionId: find(collection).id, required: true, maxSelect: 1, cascadeDelete: true,
    });
    app.save(
      new Collection({
        type: "base",
        name: "guest_sets",
        fields: [
          {
            name: "id", type: "text", primaryKey: true, required: true, system: true, min: 36, max: 36,
            pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
            autogeneratePattern: "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
          },
          relation("band", "bands"),
          relation("set", "setlists"),
          // Whose device leads the display.
          relation("created_by", "users"),
          { name: "token_hash", type: "text", required: true, max: 64, hidden: true },
          { name: "chords", type: "bool" },
          // What is shown, as [entry of the set, song], and the texts in the
          // same order. Apart, so that turning a page reads no texts.
          { name: "items", type: "json", maxSize: 100000, hidden: true },
          { name: "songs", type: "json", maxSize: 5000000, hidden: true },
          { name: "until", type: "date", required: true },
          { name: "created", type: "autodate", onCreate: true, onUpdate: false },
          { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
        ],
        indexes: [
          "CREATE UNIQUE INDEX idx_guest_sets_band ON guest_sets (band)",
          "CREATE UNIQUE INDEX idx_guest_sets_token ON guest_sets (token_hash)",
        ],
      }),
    );

    const orgs = find("organizations");
    orgs.fields.add(new BoolField({ name: "guest_sets" }));
    app.save(orgs);

    // A hundred guests in one Wi-Fi are one address: each reads the set, opens
    // the line, says what it wants to hear, and all of them again when the
    // Wi-Fi was gone. First in the list, or "/api/" would count them.
    const settings = app.settings();
    const more = ["/api/ssc/guest-set", "/api/realtime"];
    settings.rateLimits.rules = [
      ...more.map((label) => ({ label, audience: "@guest", duration: 10, maxRequests: 1000 })),
      ...(settings.rateLimits.rules || []),
    ];
    app.save(settings);
  },
  () => {
    throw new Error("1801200000_guest_sets is not reversible; restore a backup.");
  },
);
