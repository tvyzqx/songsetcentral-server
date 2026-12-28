/// <reference path="../pb_data/types.d.ts" />

// Singing along without the app; the logic is in lib/guest_sets.js.

routerAdd("GET", "/setlist", (e) => require(`${__hooks}/lib/pages.js`).page(e, "setlist"));

routerAdd("GET", "/api/ssc/guest-set", (e) =>
  require(`${__hooks}/lib/guest_sets.js`).read(e));

routerAdd("GET", "/api/ssc/guest-sets/{id}", (e) =>
  require(`${__hooks}/lib/guest_sets.js`).show(e), $apis.requireAuth("users"));
routerAdd("POST", "/api/ssc/guest-sets", (e) =>
  require(`${__hooks}/lib/guest_sets.js`).create(e), $apis.requireAuth("users"));
routerAdd("PATCH", "/api/ssc/guest-sets/{id}", (e) =>
  require(`${__hooks}/lib/guest_sets.js`).update(e), $apis.requireAuth("users"));
routerAdd("DELETE", "/api/ssc/guest-sets/{id}", (e) =>
  require(`${__hooks}/lib/guest_sets.js`).end(e), $apis.requireAuth("users"));

onRecordAfterCreateSuccess((e) => {
  e.next();
  require(`${__hooks}/lib/guest_sets.js`).moved(e.app, e.record);
}, "stage_sessions");

onRecordAfterUpdateSuccess((e) => {
  e.next();
  require(`${__hooks}/lib/guest_sets.js`).moved(e.app, e.record);
}, "stage_sessions");

onRecordAfterDeleteSuccess((e) => {
  e.next();
  require(`${__hooks}/lib/guest_sets.js`).ended(e.app, e.record);
}, "guest_sets");

// Whoever loses the right, a group or an organization that goes or changes
// its switch.
onRecordAfterUpdateSuccess((e) => {
  e.next();
  require(`${__hooks}/lib/guest_sets.js`).recheck(e.app);
}, "memberships", "org_memberships", "bands", "organizations");

onRecordAfterDeleteSuccess((e) => {
  e.next();
  require(`${__hooks}/lib/guest_sets.js`).recheck(e.app);
}, "memberships", "org_memberships");

// A set or a song that is deleted, or not the group's any more.
onRecordAfterUpdateSuccess((e) => {
  e.next();
  require(`${__hooks}/lib/guest_sets.js`).changed(e.app, e.record);
}, "setlists", "songs");

cronAdd("ssc_guest_sets", "* * * * *", () => {
  require(`${__hooks}/lib/guest_sets.js`).recheck($app);
});
