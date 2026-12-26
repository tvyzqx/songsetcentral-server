/// <reference path="../pb_data/types.d.ts" />

// Storage limit per organization (ADR-0070) and per person for personal
// PDFs (ADR-0083); the logic is in lib/storage.js.

// The check and the insert run in one write transaction (PocketBase writes
// through a single connection), so parallel uploads cannot both pass it;
// sync.pb.js runs the save in this transaction too.
onRecordCreateRequest((e) => {
  e.app.runInTransaction((txApp) => {
    e.app = txApp;
    require(`${__hooks}/lib/storage.js`).checkUpload(e);
    e.next();
  });
}, "attachments", "personal_attachments");

// `size_bytes` belongs to the file, which never changes (attachments.pb.js):
// users cannot change it afterwards.
onRecordUpdateRequest((e) => {
  if (e.auth && e.auth.collection().name === "users") {
    e.record.set("size_bytes", e.record.original().getInt("size_bytes"));
  }
  e.next();
}, "attachments", "personal_attachments");

routerAdd("GET", "/api/ssc/organizations/{id}/storage", (e) =>
  require(`${__hooks}/lib/storage.js`).storage(e), $apis.requireAuth("users"));

routerAdd("GET", "/api/ssc/organizations/{id}/storage/groups", (e) =>
  require(`${__hooks}/lib/storage.js`).storageOfGroups(e), $apis.requireAuth("users"));

// Equal files share their place on the disk (lib/dedupe.js).
cronAdd("ssc_dedupe", "37 2 * * *", () => {
  const r = require(`${__hooks}/lib/dedupe.js`).run($app);
  if (r.linked > 0) $app.logger().info("Equal files share their place now", "files", r.linked, "bytes", r.bytes);
});

//   pocketbase dedupe                 the same now
$app.rootCmd.addCommand(new Command({
  use: "dedupe",
  short: "Stores equal files only once (SongSetCentral)",
  silenceUsage: true,
  runE: () => {
    const r = require(`${__hooks}/lib/dedupe.js`).run($app);
    console.log(`files checked: ${r.checked}, now shared: ${r.linked}, saved: ${(r.bytes / 1048576).toFixed(1)} MB`);
  },
}));

routerAdd("GET", "/api/ssc/organizations/{id}/personal-storage", (e) =>
  require(`${__hooks}/lib/storage.js`).personalStorage(e), $apis.requireAuth("users"));
