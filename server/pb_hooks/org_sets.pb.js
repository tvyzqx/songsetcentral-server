/// <reference path="../pb_data/types.d.ts" />

// Sets of the other bands of the organization, read-only (ADR-0081, #1677);
// the logic is in lib/org_sets.js.
routerAdd("GET", "/api/setding/org-sets", (e) =>
  require(`${__hooks}/lib/org_sets.js`).orgSets(e), $apis.requireAuth("users"));
