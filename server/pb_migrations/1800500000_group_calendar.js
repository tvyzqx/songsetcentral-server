/// <reference path="../pb_data/types.d.ts" />

// The calendar of a group (SongSetCentral 0.1.4): dates, rehearsals and polls
// with the replies of the members.
//
// - `events`, `rehearsals`, `polls`: read by the members of the band, written
//   by its leaders and planners and by organization admins, exactly like
//   sets. Changes are merged field by field (`field_revs`, lib/fields.js) and
//   deleted ones stay in the trash for 30 days.
// - `event_replies` (yes, maybe, no) and `poll_answers`: read by the members
//   of the band, written only by the person themselves, and only while they
//   are a member. calendar.pb.js checks that the target belongs to the band.
//
// Sets get the date they are for and can be templates. Older apps do not
// know the collections and never ask for them.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    const bands = app.findCollectionByNameOrId("bands");
    const setlists = app.findCollectionByNameOrId("setlists");
    const AUTH = `@request.auth.collectionName = "users"`;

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
    const sync = [
      { name: "revision", type: "number", onlyInt: true, min: 0 },
      relation("updated_by", users, false, false),
      { name: "deleted", type: "bool" },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ];
    const trash = [
      { name: "deleted_at", type: "date" },
      { name: "purged", type: "bool" },
      { name: "field_revs", type: "json", maxSize: 5000, hidden: true },
    ];

    // The rules of sets, so whoever plans the sets plans the dates.
    const planned = (name, fields) => {
      const c = new Collection({
        type: "base",
        name,
        fields: [id, relation("band", bands, true, true), ...fields, ...sync, ...trash],
        indexes: [`CREATE INDEX idx_${name}_band_revision ON ${name} (band, revision)`],
      });
      c.listRule = setlists.listRule;
      c.viewRule = setlists.viewRule;
      c.createRule = setlists.createRule;
      c.updateRule = setlists.updateRule;
      c.deleteRule = null;
      app.save(c);
      return c;
    };

    const events = planned("events", [
      text("title", 500, true),
      text("type", 40),
      { name: "starts_at", type: "date", required: true },
      { name: "ends_at", type: "date" },
      text("location", 500),
      text("meeting_point", 500),
      text("contact", 500),
      text("clothing", 1000),
      text("equipment", 1000),
      text("travel", 1000),
      text("parking", 1000),
      text("catering", 1000),
      text("notes", 5000),
    ]);
    const rehearsals = planned("rehearsals", [
      text("title", 500, true),
      { name: "starts_at", type: "date" },
      relation("event", events, false, false),
      text("agenda", 5000),
      text("goals", 5000),
      text("follow_up", 5000),
      // The songs and to-dos: a list of {id, title, song, status}.
      { name: "tasks", type: "json", maxSize: 200000 },
    ]);
    const polls = planned("polls", [
      text("title", 500, true),
      { name: "options", type: "json", maxSize: 20000 },
      { name: "closed", type: "bool" },
    ]);

    // Everyone in the band sees who comes; only the person themselves replies.
    const own = (name, fields, indexes) => {
      const member = `(band != "" && @request.auth.acc_bands ~ band)`;
      const c = new Collection({
        type: "base",
        name,
        fields: [
          id,
          relation("band", bands, true, true),
          relation("user", users, true, true),
          ...fields,
          ...sync,
        ],
        indexes: [`CREATE INDEX idx_${name}_band_revision ON ${name} (band, revision)`, ...indexes],
      });
      c.listRule = setlists.listRule;
      c.viewRule = setlists.viewRule;
      c.createRule = `${AUTH} && user = @request.auth.id && ${member} && band.deleted = false`;
      c.updateRule =
        `${AUTH} && user = @request.auth.id && ${member} && band.deleted = false` +
        ` && @request.body.user:changed = false && @request.body.band:changed = false`;
      c.deleteRule = null;
      return c;
    };
    const replies = own(
      "event_replies",
      [
        relation("event", events, false, true),
        relation("rehearsal", rehearsals, false, true),
        { name: "status", type: "select", maxSelect: 1, required: true, values: ["yes", "maybe", "no"] },
        text("note", 500),
      ],
      [
        "CREATE UNIQUE INDEX idx_event_replies_user_event ON event_replies (user, event) WHERE event != ''",
        "CREATE UNIQUE INDEX idx_event_replies_user_rehearsal ON event_replies (user, rehearsal) WHERE rehearsal != ''",
      ],
    );
    replies.updateRule +=
      ` && @request.body.event:changed = false && @request.body.rehearsal:changed = false`;
    app.save(replies);
    const answers = own(
      "poll_answers",
      [relation("poll", polls, true, true), { name: "answers", type: "json", maxSize: 20000 }],
      ["CREATE UNIQUE INDEX idx_poll_answers_user_poll ON poll_answers (user, poll)"],
    );
    answers.updateRule += ` && @request.body.poll:changed = false`;
    app.save(answers);

    setlists.fields.add(
      new RelationField({
        name: "event",
        collectionId: events.id,
        maxSelect: 1,
        cascadeDelete: false,
      }),
    );
    setlists.fields.add(new BoolField({ name: "template" }));
    app.save(setlists);
  },
  () => {
    throw new Error("1800500000_group_calendar is not reversible; restore a backup.");
  },
);
