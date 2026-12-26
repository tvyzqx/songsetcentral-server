/// <reference path="../pb_data/types.d.ts" />

// Administration of an organization (KONZEPT chapter 3):
//
// - `audit_log`: who changed roles, invited, removed people, deleted what.
//   Written by the server only (pb_hooks/lib/audit.js), read by the
//   organization's admins, deleted after SSC_AUDIT_DAYS (90).
// - `invites`: `max_uses` (0: no limit, as before) and `uses`.
// - `read_keys`: keys with which a group's own website reads its dates, sets
//   or song titles (pb_hooks/lib/read_keys.js). Off until an admin turns
//   them on for the organization (`organizations.read_keys`).
//
// Older apps do not know any of this and work as before.
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const organizations = app.findCollectionByNameOrId("organizations");
  const bands = app.findCollectionByNameOrId("bands");
  const invites = app.findCollectionByNameOrId("invites");
  const AUTH = `@request.auth.collectionName = "users"`;

  const id = {
    name: "id",
    type: "text",
    primaryKey: true,
    required: true,
    system: true,
    min: 36,
    max: 36,
    pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    autogeneratePattern: "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
  };
  const relation = (name, collection, required, cascadeDelete) => ({
    name, type: "relation", collectionId: collection.id, required, maxSelect: 1, cascadeDelete,
  });
  const orgAdmin = (field) => `(${field} != "" && @request.auth.acc_org_admin ~ ${field})`;

  const audit = new Collection({
    type: "base",
    name: "audit_log",
    fields: [
      id,
      relation("organization", organizations, true, true),
      { name: "action", type: "text", required: true, max: 60 },
      relation("actor", users, false, false),
      { name: "actor_name", type: "text", max: 300 },
      relation("person", users, false, false),
      { name: "person_name", type: "text", max: 300 },
      { name: "band_name", type: "text", max: 200 },
      { name: "details", type: "json", maxSize: 4000 },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    ],
    indexes: ["CREATE INDEX idx_audit_log_org_created ON audit_log (organization, created)"],
  });
  audit.listRule = `${AUTH} && ${orgAdmin("organization")}`;
  audit.viewRule = audit.listRule;
  app.save(audit);

  invites.fields.add(new NumberField({ name: "max_uses", onlyInt: true, min: 0, max: 1000 }));
  invites.fields.add(new NumberField({ name: "uses", onlyInt: true, min: 0 }));
  invites.updateRule =
    `(${invites.updateRule}) && @request.body.max_uses:isset = false && @request.body.uses:isset = false`;
  app.save(invites);

  organizations.fields.add(new BoolField({ name: "read_keys" }));
  app.save(organizations);

  const keys = new Collection({
    type: "base",
    name: "read_keys",
    fields: [
      id,
      relation("band", bands, true, true),
      { name: "name", type: "text", required: true, max: 100 },
      { name: "scopes", type: "select", required: true, maxSelect: 3, values: ["events", "setlists", "songs"] },
      { name: "key_hash", type: "text", required: true, hidden: true },
      relation("created_by", users, false, false),
      { name: "expires", type: "date", required: true },
      { name: "revoked", type: "bool" },
      { name: "last_used", type: "date" },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_read_keys_hash ON read_keys (key_hash)"],
  });
  keys.listRule =
    `${AUTH} && ((band != "" && @request.auth.acc_band_admin ~ band) || ${orgAdmin("band.organization")})`;
  keys.viewRule = keys.listRule;
  app.save(keys);
});
