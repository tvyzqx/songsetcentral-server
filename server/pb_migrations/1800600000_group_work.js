/// <reference path="../pb_data/types.d.ts" />

// Working together in a group (SongSetCentral 0.1.5).
//
// - `posts`, `post_reads`: the board of a group. Its leaders write, everyone
//   reads; that someone has read a post is seen by them and the leaders.
// - `song_media`: recordings and links to a song, for one group. A collection
//   of its own: older apps would take a recording in `attachments` for a
//   picture.
// - `group_marks`: pen marks of the leaders for the whole group. Apart from
//   the private `annotations`, so nobody's own marks can get mixed up.
// - `stage_sessions`: which song and place the group is at, one per group.
//   Not part of the sync: only the present moment counts.
// - `calendar_links`: the secret address of a person's calendar, as a hash.
//   No rules: only lib/calendar_links.js works with it.
//
// Dates and sets get who plays what, rehearsals a timetable, versions whether
// they hold text and notes joined. Older apps never send these fields, and a
// field that is not sent is not changed.
migrate(
  (app) => {
    const find = (name) => app.findCollectionByNameOrId(name);
    const users = find("users");
    const bands = find("bands");
    const songs = find("songs");
    const setlists = find("setlists");
    const versions = find("song_versions");
    const MB = 1024 * 1024;
    const AUTH = `@request.auth.collectionName = "users"`;
    const LEADS =
      `((band != "" && @request.auth.acc_band_admin ~ band)` +
      ` || (band.organization != "" && @request.auth.acc_org_admin ~ band.organization))`;
    const MEMBER = `(band != "" && @request.auth.acc_bands ~ band)`;

    const id = {
      name: "id",
      type: "text",
      primaryKey: true,
      required: true,
      system: true,
      min: 36,
      max: 36,
      pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
      autogeneratePattern:
        "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
    };
    const relation = (name, collection, required, cascadeDelete) => ({
      name,
      type: "relation",
      collectionId: collection.id,
      required,
      maxSelect: 1,
      cascadeDelete,
    });
    const text = (name, max, required) => ({ name, type: "text", max, required: required || false });
    const dates = [
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ];
    const sync = [
      { name: "revision", type: "number", onlyInt: true, min: 0 },
      relation("updated_by", users, false, false),
      { name: "deleted", type: "bool" },
      ...dates,
    ];
    const trash = [
      { name: "deleted_at", type: "date" },
      { name: "purged", type: "bool" },
    ];
    const revs = { name: "field_revs", type: "json", maxSize: 5000, hidden: true };
    const byBand = (name) => `CREATE INDEX idx_${name}_band_revision ON ${name} (band, revision)`;

    // --- board ---------------------------------------------------------------------------
    const posts = new Collection({
      type: "base",
      name: "posts",
      fields: [
        id,
        relation("band", bands, true, true),
        text("title", 500, true),
        text("body", 5000),
        { name: "pinned", type: "bool" },
        { name: "posted_at", type: "date" },
        relation("created_by", users, false, false),
        ...sync,
        ...trash,
        revs,
      ],
      indexes: [byBand("posts")],
    });
    posts.listRule = setlists.listRule;
    posts.viewRule = setlists.viewRule;
    posts.createRule = `${AUTH} && ${LEADS} && band.deleted = false`;
    posts.updateRule =
      `${AUTH} && @request.body.band:changed = false` +
      ` && @request.body.created_by:changed = false && ${LEADS} && band.deleted = false`;
    posts.deleteRule = null;
    app.save(posts);

    const reads = new Collection({
      type: "base",
      name: "post_reads",
      fields: [
        id,
        relation("band", bands, true, true),
        relation("user", users, true, true),
        relation("post", posts, true, true),
        text("status", 10),
        ...sync,
      ],
      indexes: [
        byBand("post_reads"),
        "CREATE UNIQUE INDEX idx_post_reads_user_post ON post_reads (user, post)",
      ],
    });
    reads.listRule = `${setlists.listRule} && (user = @request.auth.id || ${LEADS})`;
    reads.viewRule = reads.listRule;
    reads.createRule = `${AUTH} && user = @request.auth.id && ${MEMBER} && band.deleted = false`;
    reads.updateRule =
      `${reads.createRule} && @request.body.user:changed = false` +
      ` && @request.body.band:changed = false && @request.body.post:changed = false`;
    reads.deleteRule = null;
    app.save(reads);

    // --- recordings and links ------------------------------------------------------------
    // Seen by the group as long as the song is shared with it, like versions.
    const media = new Collection({
      type: "base",
      name: "song_media",
      fields: [
        id,
        relation("organization", find("organizations"), true, true),
        relation("band", bands, true, true),
        relation("song", songs, true, true),
        { name: "kind", type: "select", required: true, maxSelect: 1, values: ["audio", "link"] },
        text("name", 500, true),
        text("url", 2000),
        {
          name: "file",
          type: "file",
          maxSelect: 1,
          maxSize: 25 * MB,
          mimeTypes: [
            "audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav", "audio/ogg",
            "application/ogg", "audio/flac", "audio/aiff", "video/mp4", "audio/webm", "video/webm",
          ],
          protected: true,
        },
        { name: "size_bytes", type: "number", onlyInt: true, min: 0 },
        { name: "sha256", type: "text", max: 64, pattern: "^([0-9a-f]{64})?$" },
        relation("created_by", users, false, false),
        ...sync,
        ...trash,
      ],
      indexes: [byBand("song_media"), "CREATE INDEX idx_song_media_song ON song_media (song)"],
    });
    media.listRule = versions.listRule;
    media.viewRule = versions.viewRule;
    // Who of the group may add and remove is in lib/media.js.
    media.createRule = `${versions.createRule} && organization = band.organization`;
    media.updateRule = `${versions.updateRule} && @request.body.organization:changed = false`;
    media.deleteRule = null;
    app.save(media);

    // --- marks of the leaders --------------------------------------------------------------
    const marks = new Collection({
      type: "base",
      name: "group_marks",
      fields: [
        id,
        relation("band", bands, true, true),
        relation("song", songs, true, true),
        relation("attachment", find("attachments"), false, true),
        { name: "data", type: "json", maxSize: 1000000 },
        ...sync,
      ],
      indexes: [
        byBand("group_marks"),
        "CREATE UNIQUE INDEX idx_group_marks_place ON group_marks (band, song, attachment)",
      ],
    });
    marks.listRule = versions.listRule;
    marks.viewRule = versions.viewRule;
    marks.createRule =
      `${versions.createRule} && ${LEADS}` +
      ` && (@request.body.attachment:isset = false || @request.body.attachment = ""` +
      ` || @request.body.attachment.song = @request.body.song)`;
    marks.updateRule =
      `${versions.updateRule.replace(" && @request.body.created_by:changed = false", "")}` +
      ` && ${LEADS} && @request.body.attachment:changed = false`;
    marks.deleteRule = null;
    app.save(marks);

    // --- turning pages together --------------------------------------------------------------
    const stage = new Collection({
      type: "base",
      name: "stage_sessions",
      fields: [
        id,
        relation("band", bands, true, true),
        relation("leader", users, false, true),
        text("song", 36),
        text("set", 36),
        text("item", 80),
        // Where in the song; what the numbers mean is up to the app.
        { name: "place", type: "json", maxSize: 2000 },
        { name: "active", type: "bool" },
        { name: "step", type: "number", onlyInt: true, min: 0 },
        ...dates,
      ],
      indexes: ["CREATE UNIQUE INDEX idx_stage_sessions_band ON stage_sessions (band)"],
    });
    stage.listRule = setlists.listRule;
    stage.viewRule = setlists.viewRule;
    stage.createRule = setlists.createRule;
    stage.updateRule = setlists.updateRule;
    stage.deleteRule = null;
    app.save(stage);

    // --- calendar links ---------------------------------------------------------------------
    app.save(
      new Collection({
        type: "base",
        name: "calendar_links",
        fields: [
          id,
          relation("user", users, true, true),
          { name: "token_hash", type: "text", required: true, max: 64, hidden: true },
          text("lang", 5),
          ...dates,
        ],
        indexes: [
          "CREATE UNIQUE INDEX idx_calendar_links_user ON calendar_links (user)",
          "CREATE UNIQUE INDEX idx_calendar_links_token ON calendar_links (token_hash)",
        ],
      }),
    );
    const settings = app.settings();
    const label = "/calendar/";
    settings.rateLimits.rules = [
      { label, audience: "", duration: 60, maxRequests: 60 },
      ...(settings.rateLimits.rules || []).filter((r) => r.label !== label),
    ];
    app.save(settings);

    // --- new fields ---------------------------------------------------------------------------
    // A list of {id, user, name, part, away}: who plays or sings what.
    const events = find("events");
    events.fields.add(new JSONField({ name: "cast", maxSize: 100000 }));
    app.save(events);
    setlists.fields.add(new JSONField({ name: "cast", maxSize: 100000 }));
    app.save(setlists);
    // {order: [id], minutes: {id: n}, now: id, since: time}; ids are those of `tasks`.
    const rehearsals = find("rehearsals");
    rehearsals.fields.add(new JSONField({ name: "plan", maxSize: 50000 }));
    app.save(rehearsals);
    versions.fields.add(new BoolField({ name: "joined" }));
    app.save(versions);
  },
  () => {
    throw new Error("1800600000_group_work is not reversible; restore a backup.");
  },
);
