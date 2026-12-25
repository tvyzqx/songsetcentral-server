/// <reference path="../pb_data/types.d.ts" />

// Report screenshots count against the organization's storage limit
// (ADR-0070, issue #1619): `screenshot_bytes` of a mistake report is the
// size of its screenshot, set by the server from the uploaded file
// (pb_hooks/lib/storage.js). Existing records get the size of their stored
// file here.

/// Sets `screenshot_bytes` of every report that has a screenshot to the
/// size of the stored file, without touching anything else (no new
/// revision: the value only matters to the server).
function fillSizes(app) {
  const records = app.findRecordsByFilter("song_reports", "screenshot != ''", "", 0, 0);
  if (records.length === 0) return;
  const fs = app.newFilesystem();
  try {
    for (const record of records) {
      let size = null;
      try {
        size = fs.attributes(`${record.baseFilesPath()}/${record.getString("screenshot")}`).size;
      } catch (_) {
        size = null; // The file is missing; the value stays 0.
      }
      if (size === null) continue;
      app
        .db()
        .newQuery("UPDATE song_reports SET screenshot_bytes = {:size} WHERE id = {:id}")
        .bind({ size: size, id: record.id })
        .execute();
    }
  } finally {
    fs.close();
  }
}

migrate(
  (app) => {
    const reports = app.findCollectionByNameOrId("song_reports");
    reports.fields.add(new NumberField({ name: "screenshot_bytes", onlyInt: true, min: 0 }));
    app.save(reports);
    fillSizes(app);
  },
  (app) => {
    const reports = app.findCollectionByNameOrId("song_reports");
    reports.fields.removeByName("screenshot_bytes");
    app.save(reports);
  },
);
