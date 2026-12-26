/// <reference path="../pb_data/types.d.ts" />

// Board, recordings, lineup and turning pages together; the logic is in
// lib/group.js. The secret calendar address is in lib/calendar_links.js.

onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/group.js`).checkPost(e);
  e.next();
}, "posts");

onRecordUpdateRequest((e) => {
  require(`${__hooks}/lib/group.js`).checkPost(e);
  e.next();
}, "posts");

// Before lineup.pb.js, which checks the people the cast puts there.
onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/group.js`).checkCast(e);
  e.next();
}, "events", "setlists");

onRecordUpdateRequest((e) => {
  if (!e.record.getBool("purged")) require(`${__hooks}/lib/group.js`).checkCast(e);
  e.next();
}, "events", "setlists");

onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/group.js`).checkPlan(e.record);
  e.next();
}, "rehearsals");

onRecordUpdateRequest((e) => {
  require(`${__hooks}/lib/group.js`).checkPlan(e.record);
  e.next();
}, "rehearsals");

// The storage limit and the insert run in one transaction, like attachments.
onRecordCreateRequest((e) => {
  e.app.runInTransaction((txApp) => {
    e.app = txApp;
    require(`${__hooks}/lib/group.js`).checkMediaCreate(e);
    require(`${__hooks}/lib/storage.js`).checkUpload(e);
    e.next();
  });
}, "song_media");

onRecordUpdateRequest((e) => {
  require(`${__hooks}/lib/group.js`).checkMediaUpdate(e);
  e.next();
}, "song_media");

onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/group.js`).checkStage(e);
  e.next();
}, "stage_sessions");

onRecordUpdateRequest((e) => {
  require(`${__hooks}/lib/group.js`).checkStage(e);
  e.next();
}, "stage_sessions");

routerAdd("GET", "/api/ssc/calendar-link", (e) =>
  require(`${__hooks}/lib/calendar_links.js`).state(e), $apis.requireAuth("users"));

routerAdd("POST", "/api/ssc/calendar-link", (e) =>
  require(`${__hooks}/lib/calendar_links.js`).create(e), $apis.requireAuth("users"));

routerAdd("DELETE", "/api/ssc/calendar-link", (e) =>
  require(`${__hooks}/lib/calendar_links.js`).revoke(e), $apis.requireAuth("users"));

routerAdd("GET", "/calendar/{file}", (e) =>
  require(`${__hooks}/lib/calendar_links.js`).feed(e));
