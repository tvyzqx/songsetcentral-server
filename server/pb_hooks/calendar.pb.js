/// <reference path="../pb_data/types.d.ts" />

// Dates, rehearsals, polls and posts of a group; the logic is in lib/calendar.js.

onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/calendar.js`).checkReply(e);
  e.next();
}, "event_replies", "poll_answers", "post_reads");

onRecordUpdateRequest((e) => {
  require(`${__hooks}/lib/calendar.js`).checkReply(e);
  e.next();
}, "event_replies", "poll_answers", "post_reads");

onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/calendar.js`).checkPoll(e.record);
  e.next();
}, "polls");

onRecordUpdateRequest((e) => {
  if (!e.record.getBool("purged")) require(`${__hooks}/lib/calendar.js`).checkPoll(e.record);
  e.next();
}, "polls");

// A set and a rehearsal can only belong to a date of their own band. A date
// that was deleted meanwhile does not stand in the way of saving the set.
onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/calendar.js`).sameBand(e.app, e.record, "event");
  e.next();
}, "setlists", "rehearsals");

onRecordUpdateRequest((e) => {
  if (e.record.getString("event") !== e.record.original().getString("event")) {
    require(`${__hooks}/lib/calendar.js`).sameBand(e.app, e.record, "event");
  }
  e.next();
}, "setlists", "rehearsals");

// Two people who change the same date at the same time: like sets.
onRecordUpdateRequest((e) => {
  e.app.runInTransaction((txApp) => {
    e.app = txApp;
    const content = require(`${__hooks}/lib/calendar.js`).CONTENT;
    require(`${__hooks}/lib/fields.js`).checkConflict(e, content[e.record.collection().name]);
    e.next();
  });
}, "events", "rehearsals", "polls", "posts");

// Who came and what they answered goes for good with a purged date.
onRecordUpdateExecute((e) => {
  const purging = e.record.getBool("purged") && !e.record.original().getBool("purged");
  e.next();
  if (purging) require(`${__hooks}/lib/calendar.js`).deleteReplies(e.app, e.record);
}, "events", "rehearsals", "polls", "posts");
