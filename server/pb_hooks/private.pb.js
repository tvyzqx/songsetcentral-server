/// <reference path="../pb_data/types.d.ts" />

// Private libraries; the logic is in lib/private.js.

routerAdd("GET", "/api/ssc/private-library", (e) =>
  require(`${__hooks}/lib/private.js`).show(e), $apis.requireAuth("users"));
routerAdd("POST", "/api/ssc/private-library", (e) =>
  require(`${__hooks}/lib/private.js`).start(e), $apis.requireAuth("users"));
routerAdd("DELETE", "/api/ssc/private-library", (e) =>
  require(`${__hooks}/lib/private.js`).stop(e), $apis.requireAuth("users"));

// Only reading in the 30 days. Every collection people write to that belongs
// to an organization, a group or a song.
onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/private.js`).checkWrite(e, "create");
  e.next();
}, "bands", "memberships", "org_memberships", "songs", "attachments", "setlists", "overlays", "song_shares", "song_versions", "version_files", "annotations", "song_reports", "contacts", "personal_attachments", "events", "rehearsals", "polls", "event_replies", "poll_answers", "posts", "post_reads", "song_media", "group_marks", "stage_sessions");

onRecordUpdateRequest((e) => {
  require(`${__hooks}/lib/private.js`).checkWrite(e, "update");
  e.next();
}, "organizations", "bands", "memberships", "org_memberships", "songs", "attachments", "setlists", "overlays", "song_shares", "song_versions", "version_files", "annotations", "song_reports", "contacts", "personal_attachments", "events", "rehearsals", "polls", "event_replies", "poll_answers", "posts", "post_reads", "song_media", "group_marks", "stage_sessions");

onRecordDeleteRequest((e) => {
  require(`${__hooks}/lib/private.js`).checkWrite(e, "delete");
  e.next();
}, "bands", "memberships", "org_memberships", "songs", "attachments", "setlists", "overlays", "song_shares", "song_versions", "version_files", "annotations", "song_reports", "contacts", "personal_attachments", "events", "rehearsals", "polls", "event_replies", "poll_answers", "posts", "post_reads", "song_media", "group_marks", "stage_sessions");

// One person, also against the operator's administration.
onRecordCreateExecute((e) => {
  require(`${__hooks}/lib/private.js`).checkMember(e.app, e.record);
  e.next();
  require(`${__hooks}/lib/private.js`).refresh(e.app, e.record.getString("user"));
}, "org_memberships");

onRecordUpdateExecute((e) => {
  require(`${__hooks}/lib/private.js`).checkMember(e.app, e.record);
  e.next();
  require(`${__hooks}/lib/private.js`).refresh(e.app, e.record.getString("user"));
}, "org_memberships");

onRecordDeleteExecute((e) => {
  const user = e.record.getString("user");
  e.next();
  require(`${__hooks}/lib/private.js`).refresh(e.app, user);
}, "org_memberships");

onRecordCreateExecute((e) => {
  require(`${__hooks}/lib/private.js`).checkInvite(e.app, e.record);
  e.next();
}, "invites");

// An organization that changes its switch, closes or comes back.
onRecordUpdateExecute((e) => {
  const before = e.record.original();
  const changed = ["private_libraries", "deleted"].some((f) => before.getBool(f) !== e.record.getBool(f));
  e.next();
  if (changed && !e.record.getBool("personal")) require(`${__hooks}/lib/private.js`).refreshAll(e.app);
}, "organizations");

cronAdd("ssc_private_libraries", "7 3 * * *", () => {
  const removed = require(`${__hooks}/lib/private.js`).sweep($app);
  if (removed > 0) $app.logger().info("Private libraries deleted after 30 days", "count", removed);
});
