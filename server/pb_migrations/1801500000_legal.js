/// <reference path="../pb_data/types.d.ts" />

// Terms of use and reports of content (pb_hooks/lib/legal.js,
// pb_hooks/lib/content_reports.js).
//
// - `terms_acceptances`: who agreed to which wording of the terms, and when.
//   Goes with the account.
// - `content_reports`: what somebody reported to the operator, and what became
//   of it. Without the reporter once their account is gone.
//
// No rules: only the routes work with them.
migrate(
  (app) => {
    const find = (name) => app.findCollectionByNameOrId(name);
    const id = {
      name: "id", type: "text", primaryKey: true, required: true, system: true, min: 36, max: 36,
      pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
      autogeneratePattern: "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
    };
    const created = { name: "created", type: "autodate", onCreate: true, onUpdate: false };
    const relation = (name, collection, more) => ({
      name, type: "relation", collectionId: find(collection).id, maxSelect: 1, cascadeDelete: false, ...more,
    });
    app.save(new Collection({
      type: "base",
      name: "terms_acceptances",
      fields: [
        id,
        relation("user", "users", { required: true, cascadeDelete: true }),
        { name: "version", type: "text", required: true, max: 64 },
        created,
      ],
      indexes: ["CREATE UNIQUE INDEX idx_terms_acceptances ON terms_acceptances (user, version)"],
    }));
    app.save(new Collection({
      type: "base",
      name: "content_reports",
      fields: [
        id,
        { name: "collection", type: "select", required: true, maxSelect: 1, values: ["songs", "posts", "song_media"] },
        { name: "record", type: "text", required: true, max: 36 },
        relation("organization", "organizations", { required: true, cascadeDelete: true }),
        relation("band", "bands"),
        // As it was called when it was reported.
        { name: "title", type: "text", max: 500 },
        relation("reporter", "users"),
        { name: "reason", type: "select", required: true, maxSelect: 1, values: ["copyright", "personal", "illegal", "other"] },
        { name: "comment", type: "text", max: 2000 },
        { name: "status", type: "select", required: true, maxSelect: 1, values: ["open", "blocked", "restored", "deleted", "closed"] },
        // Whether blocking took it away; otherwise the group had deleted it.
        { name: "hidden", type: "bool" },
        { name: "note", type: "text", max: 2000 },
        { name: "decided_at", type: "date" },
        created,
      ],
      indexes: [
        "CREATE INDEX idx_content_reports_record ON content_reports (collection, record)",
        "CREATE INDEX idx_content_reports_status ON content_reports (status, created)",
      ],
    }));
  },
  () => {
    throw new Error("1801500000_legal is not reversible; restore a backup.");
  },
);
