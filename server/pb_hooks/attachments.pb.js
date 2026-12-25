/// <reference path="../pb_data/types.d.ts" />

// Attachment files are immutable (ADR-0004, ADR-0009): a new file is uploaded
// as a new attachment record, so there are never file conflicts. The same
// holds for personal PDFs (ADR-0083).
onRecordUpdate((e) => {
  // The purge of the trash removes the file (ADR-0043, trash.js).
  const purging = e.record.getBool("purged") && !e.record.original().getBool("purged");
  if (!purging && e.record.getString("file") !== e.record.original().getString("file")) {
    throw new BadRequestError("Attachment files cannot be replaced; create a new attachment.", {
      file: new ValidationError("immutable", "Attachment files cannot be replaced."),
    });
  }
  e.next();
}, "attachments", "personal_attachments");

// Uploads that PocketBase takes for text/xml or application/zip must be
// MusicXML (lib/scores.js); the kind follows the content.
onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/scores.js`).checkUpload(e, "file");
  e.next();
}, "attachments");

// The checksum and the kind belong to the file, which never changes.
onRecordUpdateRequest((e) => {
  if (e.auth && e.auth.collection().name === "users") {
    for (const field of ["sha256", "kind"]) {
      e.record.set(field, e.record.original().getString(field));
    }
  }
  e.next();
}, "attachments");
