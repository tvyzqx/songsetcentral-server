/// <reference path="../pb_data/types.d.ts" />

// Sharing songs with groups (docs/KONZEPT.md section 4); the logic is in
// lib/shares.js.

onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/shares.js`).prepareCreate(e);
  e.next();
}, "songs");

// The server keeps the sharing fields of a song.
onRecordUpdateRequest((e) => {
  const original = e.record.original();
  e.record.set("all_groups", original.getBool("all_groups"));
  e.record.set("groups", original.getStringSlice("groups"));
  e.next();
}, "songs");

onRecordCreateExecute((e) => {
  e.next();
  require(`${__hooks}/lib/shares.js`).createShares(e.app, e.record);
}, "songs");

onRecordCreateExecute((e) => {
  e.next();
  require(`${__hooks}/lib/shares.js`).apply(e.app, e.record.getString("song"));
}, "song_shares");

onRecordUpdateExecute((e) => {
  e.next();
  require(`${__hooks}/lib/shares.js`).apply(e.app, e.record.getString("song"));
}, "song_shares");
