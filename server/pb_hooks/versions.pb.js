/// <reference path="../pb_data/types.d.ts" />

// Versions of a song in a group (docs/KONZEPT.md section 4a); the logic is
// in lib/versions.js.

// In a transaction with the save, so that two people who write at the same
// moment cannot both pass the conflict check.
onRecordCreateRequest((e) => {
  e.app.runInTransaction((txApp) => {
    e.app = txApp;
    require(`${__hooks}/lib/versions.js`).checkCreate(e);
    e.next();
  });
}, "song_versions");

onRecordUpdateRequest((e) => {
  e.app.runInTransaction((txApp) => {
    e.app = txApp;
    require(`${__hooks}/lib/versions.js`).checkUpdate(e);
    e.next();
  });
}, "song_versions");

onRecordCreateExecute((e) => {
  const versions = require(`${__hooks}/lib/versions.js`);
  versions.defaultOnCreate(e.app, e.record);
  e.next();
  versions.keepOneDefault(e.app, e.record);
  versions.addHistory(e.app, e.record);
}, "song_versions");

onRecordUpdateExecute((e) => {
  const versions = require(`${__hooks}/lib/versions.js`);
  const purging = e.record.getBool("purged") && !e.record.original().getBool("purged");
  const changed = require(`${__hooks}/lib/fields.js`).changed(e.record, versions.CONTENT);
  e.next();
  versions.keepOneDefault(e.app, e.record);
  if (purging) versions.purgeContent(e.app, e.record);
  else if (changed.length > 0) versions.addHistory(e.app, e.record);
}, "song_versions");

onRecordCreateRequest((e) => {
  e.app.runInTransaction((txApp) => {
    e.app = txApp;
    require(`${__hooks}/lib/versions.js`).checkFileUpload(e);
    require(`${__hooks}/lib/scores.js`).checkUpload(e, "file", true);
    require(`${__hooks}/lib/storage.js`).checkUpload(e);
    e.next();
  });
}, "version_files");

onRecordUpdate((e) => {
  throw new BadRequestError("Files of versions cannot be changed; upload a new one.");
}, "version_files");

cronAdd("ssc_version_files", "47 3 * * *", () => {
  const removed = require(`${__hooks}/lib/versions.js`).sweepFiles($app);
  if (removed > 0) $app.logger().info("Unused version files removed", "files", removed);
});
