/// <reference path="../pb_data/types.d.ts" />

// The log for an organization's admins; the logic is in lib/audit.js.

// Who asks for the change, for the hooks below.
onRecordCreateRequest((e) => require(`${__hooks}/lib/audit.js`).during(e, () => e.next()),
  "memberships", "org_memberships", "bands");
onRecordUpdateRequest((e) => require(`${__hooks}/lib/audit.js`).during(e, () => e.next()),
  "memberships", "org_memberships", "bands", "organizations", "invites", "songs", "setlists", "attachments",
  "song_versions", "events", "rehearsals", "polls", "posts", "song_media");
onRecordDeleteRequest((e) => require(`${__hooks}/lib/audit.js`).during(e, () => e.next()), "bands", "organizations");

onRecordCreateExecute((e) => {
  e.next();
  require(`${__hooks}/lib/audit.js`).membership(e.app, e.record, null);
}, "memberships", "org_memberships");

onRecordCreateExecute((e) => {
  e.next();
  require(`${__hooks}/lib/audit.js`).groupCreated(e.app, e.record);
}, "bands");

onRecordUpdateExecute((e) => {
  const before = e.record.original();
  e.next();
  require(`${__hooks}/lib/audit.js`).membership(e.app, e.record, before);
}, "memberships", "org_memberships");

onRecordUpdateExecute((e) => {
  const before = e.record.original();
  e.next();
  require(`${__hooks}/lib/audit.js`).trashed(e.app, e.record, before);
}, "bands", "organizations", "songs", "setlists", "attachments", "song_versions", "events", "rehearsals", "polls", "posts", "song_media");

onRecordUpdateExecute((e) => {
  const before = e.record.original();
  e.next();
  require(`${__hooks}/lib/audit.js`).settings(e.app, e.record, before);
}, "bands", "organizations");

onRecordUpdateExecute((e) => {
  const before = e.record.original();
  e.next();
  require(`${__hooks}/lib/audit.js`).invite(e.app, e.record, before);
}, "invites");

// The entries are the server's, also for somebody in the admin pages.
onRecordUpdateRequest(() => {
  throw new BadRequestError("Entries of the log cannot be changed.");
}, "audit_log");

cronAdd("ssc_audit_sweep", "7 3 * * *", () => require(`${__hooks}/lib/audit.js`).sweep($app));
