/// <reference path="../pb_data/types.d.ts" />

// A version may move a song by up to three octaves, not only within one: notes
// for a soprano become notes for a bass.
migrate((app) => {
  const versions = app.findCollectionByNameOrId("song_versions");
  const steps = versions.fields.getByName("transpose");
  steps.min = -36;
  steps.max = 36;
  app.save(versions);
});
