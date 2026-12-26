/// <reference path="../pb_data/types.d.ts" />

// Limits on the number of songs, sets, open reports and annotations
// (ADR-0070, issue #1619) and of personal PDFs per song (ADR-0083); the
// logic is in lib/limits.js.

// The check and the insert run in one write transaction (PocketBase writes
// through a single connection), so parallel requests cannot both pass it;
// sync.pb.js runs the save in this transaction too.
onRecordCreateRequest((e) => {
  e.app.runInTransaction((txApp) => {
    e.app = txApp;
    require(`${__hooks}/lib/limits.js`).checkCreate(e);
    e.next();
  });
}, "songs", "setlists", "song_reports", "annotations", "personal_attachments", "events", "rehearsals", "polls", "posts", "song_media");
