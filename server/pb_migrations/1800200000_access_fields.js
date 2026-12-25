/// <reference path="../pb_data/types.d.ts" />

// SongSetCentral: access rules without joins over the memberships.
//
// Every rule asked "is there a membership of the requesting user with …"
// through `@collection.memberships` and `@collection.org_memberships`.
// PocketBase turns each into a cross join; with 100 people in 12 groups and
// 3000 songs one page took more than 30 seconds. The server now keeps the
// answer on the user (hidden text fields with the IDs, pb_hooks/lib/access.js),
// and the rules look into them: `@request.auth.acc_orgs ~ organization`.
//
// The migration rewrites the known patterns in all rules, one to one, and
// stops if one is left. The guard `!= ""` matters: `~ ""` would match.
const FIELDS = [
  "acc_orgs",
  "acc_org_admin",
  "acc_org_librarian",
  "acc_org_manage",
  "acc_bands",
  "acc_band_admin",
  "acc_band_planner",
  "acc_lead_orgs",
  "acc_set_orgs",
];

const ORG = {
  "": "acc_orgs",
  "admin|librarian|member": "acc_orgs",
  admin: "acc_org_admin",
  librarian: "acc_org_librarian",
  "admin|librarian": "acc_org_manage",
};
const BAND = { "": "acc_bands", admin: "acc_band_admin", planner: "acc_band_planner" };
const BAND_ORG = { admin: "acc_lead_orgs", "admin|planner": "acc_set_orgs" };

function check(field, path) {
  if (!field) throw new Error(`Unknown role list for ${path}`);
  // `groups` holds several groups; a song without any gives NULL, which
  // matches nothing.
  if (/(^|\.)groups\.id$/.test(path)) return `@request.auth.${field} ?~ ${path}`;
  return `(${path} != "" && @request.auth.${field} ~ ${path})`;
}

function rewrite(rule) {
  if (!rule) return rule;
  const P = "([A-Za-z_][A-Za-z0-9_.]*)";
  const A = (c) => `@collection\\.${c}:([A-Za-z0-9_]+)\\.`;
  const same = (c, n) => `@collection\\.${c}:\\${n}\\.`;
  // One role, or a list of roles in parentheses.
  const roles = (c, n) =>
    `( && (?:${same(c, n)}role \\?= "[a-z]+"` +
    `|\\(${same(c, n)}role \\?= "[a-z]+"(?: \\|\\| ${same(c, n)}role \\?= "[a-z]+")*\\)))?`;
  const names = (text) => (text ? text.match(/"[a-z]+"/g).map((r) => r.slice(1, -1)).join("|") : "");
  const scoped = (c, field) =>
    new RegExp(
      `\\(${A(c)}${field} \\?= ${P} && ${same(c, 1)}user \\?= @request\\.auth\\.id` +
        ` && ${same(c, 1)}deleted \\?= false${roles(c, 1)}\\)`,
      "g",
    );
  const viaBand = new RegExp(
    `\\(${A("memberships")}user \\?= @request\\.auth\\.id && ${same("memberships", 1)}deleted \\?= false` +
      `${roles("memberships", 1)} && ${same("memberships", 1)}band\\.organization \\?= ${P}` +
      ` && ${same("memberships", 1)}band\\.deleted \\?= false\\)`,
    "g",
  );
  return rule
    .replace(scoped("org_memberships", "organization"), (_, a, path, r) => check(ORG[names(r)], path))
    .replace(scoped("memberships", "band"), (_, a, path, r) => check(BAND[names(r)], path))
    .replace(viaBand, (_, a, r, path) => check(BAND_ORG[names(r)], path));
}

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    for (const name of FIELDS) {
      users.fields.add(new TextField({ name: name, hidden: true, max: 200000 }));
    }
    // People of the own organizations: one join over the memberships.
    const theirs = "@collection.org_memberships:theirs";
    users.listRule =
      `id = @request.auth.id || (${theirs}.user ?= id && ${theirs}.deleted ?= false` +
      ` && @request.auth.acc_orgs ?~ ${theirs}.organization)`;
    users.viewRule = users.listRule;
    app.save(users);

    for (const collection of app.findAllCollections()) {
      if (collection.system || collection.id === users.id) continue;
      let changed = false;
      for (const name of ["listRule", "viewRule", "createRule", "updateRule", "deleteRule"]) {
        const before = collection[name];
        if (!before) continue;
        const after = rewrite(before);
        if (after.includes("@collection.")) {
          throw new Error(`${collection.name}.${name} still joins memberships: ${after}`);
        }
        if (after === before) continue;
        collection[name] = after;
        changed = true;
      }
      if (changed) app.save(collection);
    }

    // The values of existing people (the same query as lib/access.js).
    const list = (from, where) =>
      `(SELECT COALESCE(group_concat(x.v, ','), '') FROM (SELECT DISTINCT ${from} ` +
      `WHERE m.user = users.id AND m.deleted = FALSE${where}) x)`;
    const org = "m.organization AS v FROM org_memberships m";
    const band = "m.band AS v FROM memberships m";
    const via = "b.organization AS v FROM memberships m JOIN bands b ON b.id = m.band AND b.deleted = FALSE";
    app
      .db()
      .newQuery(
        "UPDATE users SET " +
          `acc_orgs = ${list(org, "")}, ` +
          `acc_org_admin = ${list(org, " AND m.role = 'admin'")}, ` +
          `acc_org_librarian = ${list(org, " AND m.role = 'librarian'")}, ` +
          `acc_org_manage = ${list(org, " AND m.role IN ('admin', 'librarian')")}, ` +
          `acc_bands = ${list(band, "")}, ` +
          `acc_band_admin = ${list(band, " AND m.role = 'admin'")}, ` +
          `acc_band_planner = ${list(band, " AND m.role = 'planner'")}, ` +
          `acc_lead_orgs = ${list(via, " AND m.role = 'admin'")}, ` +
          `acc_set_orgs = ${list(via, " AND m.role IN ('admin', 'planner')")}`,
      )
      .execute();
  },
  () => {
    throw new Error("1800200000_access_fields is not reversible; restore a backup.");
  },
);
