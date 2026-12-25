/// <reference path="../../pb_data/types.d.ts" />

// What a person may access, kept on the user for the collection rules
// (migration 1800200000_access_fields.js explains why). PocketBase runs
// every hook handler in its own context, so handlers load this module with
// require().

/// Recomputes the access fields of [userId] from the memberships. Runs in
/// the transaction that changes a membership or a group, so there is no
/// moment with old rights. Saved as a record, not with a direct update:
/// PocketBase then also refreshes the person's open realtime connections.
function refresh(app, userId) {
  if (!userId) return;
  if (!app.findCollectionByNameOrId("users").fields.getByName("acc_orgs")) return;
  let user = null;
  try {
    user = app.findRecordById("users", userId);
  } catch (_) {
    return; // The account is being deleted.
  }
  const orgs = app.findRecordsByFilter(
    "org_memberships", "user = {:user} && deleted = false", "", 0, 0, { user: userId },
  );
  const bands = app.findRecordsByFilter(
    "memberships", "user = {:user} && deleted = false", "", 0, 0, { user: userId },
  );
  const ids = (records, field, roles) => [
    ...new Set(
      records
        .filter((m) => !roles || roles.includes(m.getString("role")))
        .map((m) => m.getString(field)),
    ),
  ];
  const orgsOf = (bandIds) => {
    const result = new Set();
    for (const id of bandIds) {
      const band = app.findRecordById("bands", id);
      if (!band.getBool("deleted")) result.add(band.getString("organization"));
    }
    return [...result];
  };
  const values = {
    acc_orgs: ids(orgs, "organization"),
    acc_org_admin: ids(orgs, "organization", ["admin"]),
    acc_org_librarian: ids(orgs, "organization", ["librarian"]),
    acc_org_manage: ids(orgs, "organization", ["admin", "librarian"]),
    acc_bands: ids(bands, "band"),
    acc_band_admin: ids(bands, "band", ["admin"]),
    acc_band_planner: ids(bands, "band", ["planner"]),
    acc_lead_orgs: orgsOf(ids(bands, "band", ["admin"])),
    acc_set_orgs: orgsOf(ids(bands, "band", ["admin", "planner"])),
  };
  let changed = false;
  for (const name in values) {
    const value = values[name].sort().join(",");
    if (user.getString(name) === value) continue;
    user.set(name, value);
    changed = true;
  }
  if (changed) app.saveNoValidate(user);
}

/// Everyone in a group whose state (deleted, restored) changed.
function refreshBand(app, bandId) {
  const users = new Set(
    app
      .findRecordsByFilter("memberships", "band = {:band}", "", 0, 0, { band: bandId })
      .map((m) => m.getString("user")),
  );
  for (const user of users) refresh(app, user);
}

module.exports = { refresh, refreshBand };
