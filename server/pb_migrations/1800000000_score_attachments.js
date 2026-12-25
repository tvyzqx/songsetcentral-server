/// <reference path="../pb_data/types.d.ts" />

// SongSetCentral: MusicXML scores (.musicxml, .xml, .mxl) as song
// attachments, 10 MB per file, and which attachment is the song's score.
//
// PocketBase detects the type from the content: MusicXML is text/xml, the
// compressed .mxl application/zip, MusicXML in UTF-16 text/plain. All are wider than MusicXML, so
// pb_hooks/lib/scores.js looks into such files and refuses everything that
// is no score; without it, SVGs that the server refused before would be
// accepted as text/xml.
const SCORES = ["text/xml", "application/zip", "text/plain"];
const MB = 1024 * 1024;

migrate(
  (app) => {
    const attachments = app.findCollectionByNameOrId("attachments");
    const file = attachments.fields.getByName("file");
    file.mimeTypes = [...file.mimeTypes, ...SCORES];
    file.maxSize = 10 * MB;
    attachments.fields.add(
      new SelectField({ name: "kind", maxSelect: 1, values: ["score", "other"] }),
    );
    // SHA-256 of the file as the uploading device had it (hooks cannot hash
    // binary data): other devices check their download against it, and
    // versions name the score they were made for. Fixed after the upload.
    attachments.fields.add(
      new TextField({ name: "sha256", max: 64, pattern: "^([0-9a-f]{64})?$" }),
    );
    app.save(attachments);
    const personal = app.findCollectionByNameOrId("personal_attachments");
    personal.fields.getByName("file").maxSize = 10 * MB;
    app.save(personal);
  },
  (app) => {
    const attachments = app.findCollectionByNameOrId("attachments");
    const file = attachments.fields.getByName("file");
    file.mimeTypes = [...file.mimeTypes].filter((t) => !SCORES.includes(t));
    file.maxSize = 1 * MB;
    attachments.fields.removeByName("kind");
    attachments.fields.removeByName("sha256");
    app.save(attachments);
    const personal = app.findCollectionByNameOrId("personal_attachments");
    personal.fields.getByName("file").maxSize = 1 * MB;
    app.save(personal);
  },
);
