/// <reference path="../../pb_data/types.d.ts" />

// What people do with their own account in the browser (/account), besides
// what the records API offers: sign out everywhere, and their own data.

/// POST /api/ssc/account/sign-out-everywhere: a new token key ends every
/// session, also this one.
function signOutEverywhere(e) {
  const user = e.app.findRecordById("users", e.auth.id);
  user.refreshTokenKey();
  e.app.save(user);
  return e.noContent(204);
}

function find(app, collection, filter, params) {
  return app.findRecordsByFilter(collection, filter, "", 0, 0, params);
}

/// GET /api/ssc/account/data: everything the server knows about the person,
/// and what is theirs alone. Generic on purpose: a new collection that
/// belongs to people is in it without a change here.
///
/// - records that vanish with the account (relations that cascade): whole;
/// - records of the groups the person made or changed last: only what and
///   when; the texts belong to the group and may carry others' rights;
/// - files: the person's own PDFs, as addresses to download.
function data(e) {
  const app = e.app;
  const userId = e.auth.id;
  const users = app.findCollectionByNameOrId("users");
  const user = app.findRecordById("users", userId);
  const result = {
    created: new Date().toISOString(),
    server: require(`${__hooks}/lib/invites.js`).baseUrl(app),
    account: {
      id: user.id,
      email: user.email(),
      first_name: user.getString("first_name"),
      last_name: user.getString("last_name"),
      nickname: user.getString("nickname"),
      name: user.getString("name"),
      verified: user.verified(),
      created: user.getString("created"),
      updated: user.getString("updated"),
    },
    organizations: find(app, "org_memberships", "user = {:user} && deleted = false", { user: userId }).map((m) => ({
      id: m.getString("organization"),
      name: app.findRecordById("organizations", m.getString("organization")).getString("name"),
      role: m.getString("role"),
      since: m.getString("created"),
    })),
    groups: find(app, "memberships", "user = {:user} && deleted = false", { user: userId }).map((m) => ({
      id: m.getString("band"),
      name: app.findRecordById("bands", m.getString("band")).getString("name"),
      role: m.getString("role"),
      since: m.getString("created"),
    })),
    records: {},
    contributions: [],
    files: [],
  };
  for (const collection of app.findAllCollections()) {
    if (collection.type === "view" || collection.system || collection.id === users.id) continue;
    if (["org_memberships", "memberships", "invites"].indexOf(collection.name) >= 0) continue;
    for (const field of collection.fields) {
      if (field.type() !== "relation" || field.collectionId !== users.id) continue;
      if (field.maxSelect <= 1 && field.cascadeDelete) {
        const own = find(app, collection.name, `${field.name} = {:user}`, { user: userId });
        if (own.length === 0) continue;
        // Without hidden fields, as the records API shows them.
        result.records[collection.name] = own;
        for (const r of own) addFiles(result.files, collection, r);
      } else if (field.maxSelect <= 1) {
        // Only these columns: a librarian may have made thousands of songs.
        const title = titleField(collection);
        const list = arrayOf(new DynamicModel({ id: "", title: "", created: "" }));
        app
          .db()
          .newQuery(
            `SELECT id, ${title ? `substr([[${title}]], 1, 200)` : "''"} AS title, ` +
              `${collection.fields.getByName("created") ? "created" : "''"} AS created ` +
              `FROM {{${collection.name}}} WHERE [[${field.name}]] = {:user}`,
          )
          .bind({ user: userId })
          .all(list);
        for (const r of list) {
          result.contributions.push({
            collection: collection.name, id: r.id, as: field.name, title: r.title, created: r.created,
          });
        }
      }
    }
  }
  // People enter others as contacts; the one linked to this account.
  for (const c of find(app, "contacts", "linked_user = {:user}", { user: userId })) {
    result.contacts = (result.contacts || []).concat([{
      first_name: c.getString("first_name"), last_name: c.getString("last_name"),
      nickname: c.getString("nickname"), email: c.getString("email"),
    }]);
  }
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, result);
}

/// The column to recognize a record by; entries of the log only say what
/// they are.
function titleField(collection) {
  if (collection.name === "audit_log") return "action";
  return ["title", "name"].filter((name) => collection.fields.getByName(name))[0] || "";
}

function addFiles(files, collection, record) {
  for (const field of collection.fields) {
    if (field.type() !== "file") continue;
    for (const name of record.getStringSlice(field.name)) {
      files.push({
        name: collection.fields.getByName("name") ? record.getString("name") : name,
        file: name,
        path: `/api/files/${collection.name}/${record.id}/${encodeURIComponent(name)}`,
      });
    }
  }
}

module.exports = { signOutEverywhere, data };
