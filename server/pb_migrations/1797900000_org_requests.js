/// <reference path="../pb_data/types.d.ts" />

// Requests for a new organization on an invite-only server (ADR-0079,
// stage 2, issue #1600).
//
// org_requests: somebody asks the operator for an organization `name`,
// either an account (`user`) or a person without one (`requester_name`,
// `email`). No API rule opens the collection: only the routes of
// pb_hooks/org_requests.pb.js and the superuser (admin UI) reach it. The
// operator decides with the single-use token of the mail (`token_hash`) or
// by setting `status` in the admin UI; `reason` is the sentence of a
// decline. `requested_at` and `decided_at` are set by the server; pending
// requests expire after 30 days, decided and expired ones are deleted 30
// days later (pb_hooks/lib/org_requests.js).
//
// Rate limits per client for the public routes, like the invitation routes
// (1795200000_registration.js).
const LIMITS = [
  { label: "/api/setding/organization-requests", audience: "", duration: 60, maxRequests: 10 },
  { label: "/organization-request/", audience: "", duration: 60, maxRequests: 30 },
];

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    app.save(new Collection({
      type: "base",
      name: "org_requests",
      // Deny by default: no rule, so only superusers and the hooks.
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null,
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
        { name: "name", type: "text", required: true, max: 200 },
        { name: "note", type: "text", max: 500 },
        { name: "user", type: "relation", collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { name: "requester_name", type: "text", max: 200 },
        { name: "email", type: "text", max: 254 },
        { name: "locale", type: "text", max: 2 },
        {
          name: "status",
          type: "select",
          required: true,
          maxSelect: 1,
          values: ["pending", "approved", "declined", "expired"],
        },
        { name: "reason", type: "text", max: 500 },
        { name: "token_hash", type: "text", max: 64 },
        { name: "requested_at", type: "date" },
        { name: "decided_at", type: "date" },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE INDEX idx_org_requests_status ON org_requests (status)",
        "CREATE INDEX idx_org_requests_token ON org_requests (token_hash)",
      ],
    }));

    const settings = app.settings();
    const labels = LIMITS.map((r) => r.label);
    const others = (settings.rateLimits.rules || []).filter((r) => labels.indexOf(r.label) < 0);
    settings.rateLimits.rules = LIMITS.concat(others);
    app.save(settings);
  },
  (app) => {
    const settings = app.settings();
    const labels = LIMITS.map((r) => r.label);
    settings.rateLimits.rules = (settings.rateLimits.rules || []).filter(
      (r) => labels.indexOf(r.label) < 0,
    );
    app.save(settings);
    app.delete(app.findCollectionByNameOrId("org_requests"));
  },
);
