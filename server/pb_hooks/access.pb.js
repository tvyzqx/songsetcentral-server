/// <reference path="../pb_data/types.d.ts" />

// Keeps the access fields of the users that the collection rules read
// (lib/access.js) in step with memberships and groups.

onRecordCreateExecute((e) => {
  e.next();
  require(`${__hooks}/lib/access.js`).refresh(e.app, e.record.getString("user"));
}, "memberships", "org_memberships");

onRecordUpdateExecute((e) => {
  const before = e.record.original().getString("user");
  e.next();
  const access = require(`${__hooks}/lib/access.js`);
  const now = e.record.getString("user");
  access.refresh(e.app, now);
  if (before !== now) access.refresh(e.app, before);
}, "memberships", "org_memberships");

onRecordDeleteExecute((e) => {
  const user = e.record.getString("user");
  e.next();
  require(`${__hooks}/lib/access.js`).refresh(e.app, user);
}, "memberships", "org_memberships");

onRecordUpdateExecute((e) => {
  const changed = e.record.getBool("deleted") !== e.record.original().getBool("deleted");
  e.next();
  if (changed) require(`${__hooks}/lib/access.js`).refreshBand(e.app, e.record.id);
}, "bands");
