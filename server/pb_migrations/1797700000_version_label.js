/// <reference path="../pb_data/types.d.ts" />

// Versions of a song beyond languages (ADR-0077, issue #1509).
//
// `version_label` names a version of a work in free text ("Acoustic",
// "Short"; empty = no label), at most 40 characters on one line. It is
// written like the other fields of a song, by whoever may edit it (no new
// rule), and is a link field like `work_id` and `language`: last writer wins,
// a request that changes only link fields needs no base revision
// (pb_hooks/songs.pb.js). The hooks trim it.
migrate(
  (app) => {
    const songs = app.findCollectionByNameOrId("songs");
    songs.fields.add(new TextField({ name: "version_label", max: 40, pattern: "^[^\\x00-\\x1f\\x7f]*$" }));
    app.save(songs);
  },
  (app) => {
    const songs = app.findCollectionByNameOrId("songs");
    songs.fields.removeByName("version_label");
    app.save(songs);
  },
);
