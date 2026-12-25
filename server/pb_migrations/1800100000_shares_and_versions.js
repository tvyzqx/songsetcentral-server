/// <reference path="../pb_data/types.d.ts" />

// SongSetCentral: songs are shared per group, and groups have their own
// versions of a song (docs/KONZEPT.md, sections 4 and 4a).
//
// - `song_shares`: a song is shared with one group (`band`) or with all
//   groups of the organization (`all_groups`). Members read the shares of
//   their groups, also deleted ones, so a device learns that a song was
//   withdrawn although it may not read the song any more.
// - `songs.groups` / `songs.all_groups`: the same, kept by the server
//   (pb_hooks/lib/shares.js) for the access rules, which need it on the
//   song itself to stay fast. Clients cannot write them.
// - `song_versions` replaces `arrangements`: several versions per group and
//   song, one of them the group's default, with an edit policy.
// - `song_version_history`: the last 20 states of a version.
// - `version_files`: the MusicXML file of a version that has its own notes;
//   immutable, so versions and their history can point to it.
// - `field_revs` (versions, sets): the revision each field was changed with
//   last, for merging changes of different fields (pb_hooks/lib/fields.js).
const MB = 1024 * 1024;


migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    const organizations = app.findCollectionByNameOrId("organizations");
    const bands = app.findCollectionByNameOrId("bands");
    const songs = app.findCollectionByNameOrId("songs");

    const UUID_PATTERN =
      "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";
    const UUID = {
      name: "id",
      type: "text",
      primaryKey: true,
      required: true,
      system: true,
      min: 36,
      max: 36,
      pattern: UUID_PATTERN,
      autogeneratePattern:
        "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
    };
    const relation = (name, collection, required = true) => ({
      name,
      type: "relation",
      collectionId: collection.id,
      required,
      maxSelect: 1,
      cascadeDelete: required,
    });
    const userRelation = (name) => relation(name, users, false);
    const dates = [
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ];
    const syncFields = [
      { name: "revision", type: "number", onlyInt: true, min: 0 },
      userRelation("updated_by"),
      { name: "deleted", type: "bool" },
      ...dates,
    ];

    // --- rule building blocks --------------------------------------------------------
    let alias = 0;
    const AUTH = `@request.auth.collectionName = "users"`;
    const orgRole = (org, ...roles) => {
      const m = `@collection.org_memberships:so${++alias}`;
      let rule =
        `${m}.organization ?= ${org} && ${m}.user ?= @request.auth.id` +
        ` && ${m}.deleted ?= false`;
      if (roles.length > 0) rule += ` && (${roles.map((r) => `${m}.role ?= "${r}"`).join(" || ")})`;
      return `(${rule})`;
    };
    const bandRole = (band, role) => {
      const m = `@collection.memberships:sb${++alias}`;
      let rule =
        `${m}.band ?= ${band} && ${m}.user ?= @request.auth.id && ${m}.deleted ?= false`;
      if (role) rule += ` && ${m}.role ?= "${role}"`;
      return `(${rule})`;
    };
    const orgOpen = (org) => `(${org}.deleted = false || ${orgRole(org, "admin")})`;
    // Whether the requesting user may read the song [p]: it is shared with
    // all groups or with one of theirs, or they maintain the library.
    const songVisible = (p) =>
      `(${p}all_groups = true || ${bandRole(`${p}groups.id`)}` +
      ` || ${orgRole(`${p}organization`, "admin", "librarian")})`;

    // --- songs: who sees them ----------------------------------------------------------
    songs.fields.add(new BoolField({ name: "all_groups", hidden: true }));
    songs.fields.add(
      new RelationField({
        name: "groups",
        collectionId: bands.id,
        maxSelect: 999,
        cascadeDelete: false,
        hidden: true,
      }),
    );
    // Artist, key, tempo and so on, as the app keeps them: one JSON object,
    // so new fields need no migration of every server.
    songs.fields.add(new JSONField({ name: "meta", maxSize: 20000 }));
    app.save(songs);
    songs.listRule = `${songs.listRule} && ${songVisible("")}`;
    songs.viewRule = songs.listRule;
    songs.updateRule = `${songs.updateRule} && ${songVisible("")}`;
    app.save(songs);

    const shares = new Collection({
      type: "base",
      name: "song_shares",
      fields: [
        UUID,
        relation("organization", organizations),
        relation("song", songs),
        relation("band", bands, false),
        { name: "all_groups", type: "bool" },
        ...syncFields,
      ],
      indexes: [
        "CREATE UNIQUE INDEX idx_song_shares_song_band ON song_shares (song, band)",
        "CREATE INDEX idx_song_shares_org_revision ON song_shares (organization, revision)",
        "CREATE INDEX idx_song_shares_band_revision ON song_shares (band, revision)",
      ],
    });
    shares.listRule =
      `${AUTH} && ${orgRole("organization")} && ${orgOpen("organization")}` +
      ` && (all_groups = true || ${bandRole("band")} || ${orgRole("organization", "admin", "librarian")})`;
    shares.viewRule = shares.listRule;
    // Librarians and admins share every song with every group; leaders share
    // the songs they maintain (created and changed last by them) with the
    // groups they lead.
    const sharer = (org, song, band) =>
      `(${orgRole(org, "admin", "librarian")}` +
      ` || (all_groups = false && ${bandRole(band, "admin")}` +
      ` && ${song}.created_by = @request.auth.id && ${song}.updated_by = @request.auth.id))`;
    shares.createRule =
      `${AUTH} && organization.deleted = false && song.organization = organization` +
      ` && song.deleted = false && @request.body.deleted:isset = false` +
      ` && ((all_groups = true && band = "") || (all_groups = false && band != ""` +
      ` && band.organization = organization && band.deleted = false))` +
      ` && ${sharer("organization", "song", "band")}`;
    shares.updateRule =
      `${AUTH} && organization.deleted = false && @request.body.organization:changed = false` +
      ` && @request.body.song:changed = false && @request.body.band:changed = false` +
      ` && @request.body.all_groups:changed = false` +
      ` && ${sharer("organization", "song", "band")}`;
    shares.deleteRule = null;
    app.save(shares);

    // Everything that belongs to a song follows its visibility.
    const append = (name, rules, condition) => {
      const c = app.findCollectionByNameOrId(name);
      for (const rule of rules) c[rule] = `${c[rule]} && ${condition()}`;
      app.save(c);
    };
    append("attachments", ["listRule", "viewRule", "createRule", "updateRule"], () => songVisible("song."));
    append("song_reports", ["listRule", "viewRule", "createRule", "updateRule"], () => songVisible("song."));
    for (const name of ["overlays", "annotations", "personal_attachments"]) {
      append(name, ["createRule", "updateRule"], () => songVisible("song."));
    }

    // --- groups: kind and the policy of new versions ------------------------------------
    bands.fields.add(
      new SelectField({
        name: "kind",
        maxSelect: 1,
        values: ["band", "choir", "orchestra", "club", "school", "other"],
      }),
    );
    bands.fields.add(
      new SelectField({ name: "version_policy", maxSelect: 1, values: ["leaders", "all"] }),
    );
    app.save(bands);

    // --- versions ----------------------------------------------------------------------
    app.delete(app.findCollectionByNameOrId("arrangements"));
    const versions = new Collection({
      type: "base",
      name: "song_versions",
      fields: [
        UUID,
        relation("band", bands),
        relation("song", songs),
        { name: "name", type: "text", required: true, max: 200 },
        // Everything below that is empty comes from the song.
        { name: "song_key", type: "text", max: 20 },
        { name: "transpose", type: "number", onlyInt: true, min: -11, max: 11 },
        { name: "tempo", type: "number", onlyInt: true, min: 0, max: 400 },
        { name: "time_signature", type: "text", max: 20 },
        { name: "style", type: "text", max: 100 },
        // The order of the parts: a list of {label, from, to, repeat, …}.
        { name: "sequence", type: "json", maxSize: 100000 },
        // The score (attachment ID and checksum) the bar ranges are for.
        { name: "sequence_base", type: "text", max: 200 },
        { name: "notes", type: "text", max: 10000 },
        { name: "chordpro", type: "text", max: 1000000 },
        // A record of `version_files` that belongs to this version, or "".
        { name: "score_file", type: "text", max: 36, pattern: `^(${UUID_PATTERN.slice(1, -1)})?$` },
        {
          name: "edit_policy",
          type: "select",
          required: true,
          maxSelect: 1,
          values: ["locked", "leaders", "all"],
        },
        { name: "is_default", type: "bool" },
        userRelation("created_by"),
        ...syncFields,
        { name: "deleted_at", type: "date" },
        { name: "purged", type: "bool" },
        { name: "field_revs", type: "json", maxSize: 5000, hidden: true },
      ],
      indexes: [
        "CREATE INDEX idx_song_versions_band_revision ON song_versions (band, revision)",
        "CREATE INDEX idx_song_versions_song ON song_versions (song)",
      ],
    });
    // [p] is the path to the version. The song must be shared with the
    // version's group, not just with another group of the same person.
    const versionVisible = (p) =>
      `${orgOpen(`${p}band.organization`)} && (${orgRole(`${p}band.organization`, "admin")}` +
      ` || (${bandRole(`${p}band`)} && (${p}song.all_groups = true || ${p}song.groups.id ?= ${p}band)))`;
    versions.listRule = `${AUTH} && ${versionVisible("")}`;
    versions.viewRule = versions.listRule;
    // Who may create and change versions depends on the policies; that part
    // is in pb_hooks/lib/versions.js, which answers with a reason.
    versions.createRule =
      `${AUTH} && band.deleted = false && band.organization.deleted = false` +
      ` && song.organization = band.organization && song.deleted = false` +
      ` && (song.all_groups = true || song.groups.id ?= band)` +
      ` && (${bandRole("band")} || ${orgRole("band.organization", "admin")})`;
    versions.updateRule =
      `${AUTH} && band.deleted = false && band.organization.deleted = false && song.deleted = false` +
      ` && @request.body.band:changed = false && @request.body.song:changed = false` +
      ` && @request.body.created_by:changed = false && ${versionVisible("")}`;
    versions.deleteRule = null;
    app.save(versions);

    const history = new Collection({
      type: "base",
      name: "song_version_history",
      fields: [
        UUID,
        relation("version", versions),
        { name: "revision", type: "number", onlyInt: true, min: 0 },
        // The content of the version after this change.
        { name: "data", type: "json", maxSize: 1200000 },
        userRelation("changed_by"),
        { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      ],
      indexes: [
        "CREATE INDEX idx_song_version_history ON song_version_history (version, revision)",
      ],
    });
    history.listRule = `${AUTH} && version.deleted = false && ${versionVisible("version.")}`;
    history.viewRule = history.listRule;
    app.save(history);

    const files = new Collection({
      type: "base",
      name: "version_files",
      fields: [
        UUID,
        relation("organization", organizations),
        relation("song", songs),
        relation("version", versions),
        {
          name: "file",
          type: "file",
          required: true,
          maxSelect: 1,
          maxSize: 10 * MB,
          mimeTypes: ["text/xml", "application/zip", "text/plain"],
          protected: true,
        },
        { name: "size_bytes", type: "number", onlyInt: true, min: 0 },
        { name: "sha256", type: "text", max: 64, pattern: "^([0-9a-f]{64})?$" },
        userRelation("created_by"),
        { name: "deleted", type: "bool" },
        { name: "purged", type: "bool" },
        ...dates,
      ],
      indexes: ["CREATE INDEX idx_version_files_version ON version_files (version)"],
    });
    files.listRule = `${AUTH} && version.purged = false && ${versionVisible("version.")}`;
    files.viewRule = files.listRule;
    files.createRule =
      `${AUTH} && version.deleted = false && version.band.deleted = false` +
      ` && organization.deleted = false && version.band.organization = organization` +
      ` && version.song = song && song.deleted = false` +
      ` && @request.body.deleted:isset = false && @request.body.purged:isset = false` +
      ` && ${versionVisible("version.")}`;
    app.save(files);

    // --- sets: conflict protection ------------------------------------------------------
    const setlists = app.findCollectionByNameOrId("setlists");
    setlists.fields.add(new JSONField({ name: "field_revs", maxSize: 5000, hidden: true }));
    app.save(setlists);

    // --- storage limit per organization ---------------------------------------------------
    organizations.fields.add(
      new NumberField({ name: "storage_limit_mb", onlyInt: true, min: 0 }),
    );
    organizations.createRule = `${organizations.createRule} && @request.body.storage_limit_mb:isset = false`;
    organizations.updateRule = `${organizations.updateRule} && @request.body.storage_limit_mb:isset = false`;
    app.save(organizations);

    // --- existing songs stay visible for the whole organization ----------------------------
    const nextRevision = () => {
      const row = new DynamicModel({ revision: 0 });
      app
        .db()
        .newQuery("UPDATE ssc_sync SET revision = revision + 1 WHERE id = 1 RETURNING revision")
        .one(row);
      return row.revision;
    };
    app.db().newQuery("UPDATE songs SET all_groups = TRUE").execute();
    for (const song of app.findRecordsByFilter("songs", "id != ''", "", 0, 0)) {
      const share = new Record(shares);
      share.set("organization", song.getString("organization"));
      share.set("song", song.id);
      share.set("all_groups", true);
      share.set("revision", nextRevision());
      app.saveNoValidate(share);
    }
  },
  () => {
    throw new Error("1800100000_shares_and_versions is not reversible; restore a backup.");
  },
);
