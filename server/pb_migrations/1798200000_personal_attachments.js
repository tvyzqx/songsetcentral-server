/// <reference path="../pb_data/types.d.ts" />

// Personal PDFs of a song that only their owner sees (ADR-0083, #1724).
//
// A collection of its own, so the rules of `attachments` stay untouched:
// only the owner may read and change a record, and only while they are in
// the song's organization; organization admins see nothing either, as for
// overlays and annotations (ADR-0020, ADR-0032). PDFs only, at most 1 MB,
// a protected file served with a file token. `size_bytes` is set by the
// server (storage.js); the file is immutable (attachments.pb.js). Records
// are soft-deleted (`deleted`, `deleted_at`); the trash and the purge
// follow in #1720, so users cannot set `purged` yet.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    const songs = app.findCollectionByNameOrId("songs");
    const organizations = app.findCollectionByNameOrId("organizations");
    const AUTH = `@request.auth.collectionName = "users"`;
    const m = "@collection.org_memberships:personalorg";
    const orgMember =
      `(${m}.organization ?= organization && ${m}.user ?= @request.auth.id` +
      ` && ${m}.deleted ?= false)`;

    const personal = new Collection({
      type: "base",
      name: "personal_attachments",
      fields: [
        {
          name: "id",
          type: "text",
          primaryKey: true,
          required: true,
          system: true,
          min: 36,
          max: 36,
          pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
          autogeneratePattern:
            "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
        },
        {
          name: "user",
          type: "relation",
          collectionId: users.id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          name: "song",
          type: "relation",
          collectionId: songs.id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          // Redundant (the song's organization), for the rules and the
          // storage count, as in `attachments`.
          name: "organization",
          type: "relation",
          collectionId: organizations.id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: "name", type: "text", required: true, max: 500 },
        {
          name: "file",
          type: "file",
          maxSelect: 1,
          maxSize: 1024 * 1024,
          mimeTypes: ["application/pdf"],
          protected: true,
        },
        { name: "pages", type: "number", onlyInt: true, min: 0 },
        { name: "size_bytes", type: "number", onlyInt: true, min: 0 },
        { name: "revision", type: "number", onlyInt: true, min: 0 },
        {
          name: "updated_by",
          type: "relation",
          collectionId: users.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: "deleted", type: "bool" },
        { name: "deleted_at", type: "date" },
        { name: "purged", type: "bool" },
        { name: "created", type: "autodate", onCreate: true, onUpdate: false },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE INDEX idx_personal_attachments_user_revision ON personal_attachments (user, revision)",
        "CREATE INDEX idx_personal_attachments_user_song ON personal_attachments (user, song)",
        "CREATE INDEX idx_personal_attachments_organization ON personal_attachments (organization)",
      ],
    });
    personal.listRule = `${AUTH} && user = @request.auth.id && ${orgMember}`;
    personal.viewRule = personal.listRule;
    personal.createRule =
      `${personal.listRule}` +
      ` && @request.body.user = @request.auth.id` +
      ` && song.organization = organization` +
      ` && organization.deleted = false`;
    personal.updateRule =
      `${personal.listRule}` +
      ` && @request.body.user:changed = false && @request.body.song:changed = false` +
      ` && @request.body.organization:changed = false` +
      ` && @request.body.purged:changed = false` +
      ` && organization.deleted = false`;
    personal.deleteRule = null;
    app.save(personal);
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("personal_attachments"));
  },
);
