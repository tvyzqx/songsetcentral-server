/// <reference path="../../pb_data/types.d.ts" />

// Organizations and accounts for whoever runs the server (docs/VERWALTUNG.md),
// at /operator, superusers only: names, roles, numbers and space. Never
// titles, texts or dates of the groups; private libraries appear nowhere
// here, only as numbers in lib/private.js.
//
// Everything goes through the same saves as in the app, so the hooks keep
// their rules (the last admin stays, leaving an organization leaves its
// groups) and the log of the organization names the operator.

const ROLES = ["admin", "librarian", "member"];
const PAGE = 50;
const MAX_LIMIT_MB = 1024 * 1024;

function lib(name) {
  return require(`${__hooks}/lib/${name}.js`);
}

function invalid(field, code, message) {
  return new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

function find(app, collection, id) {
  try {
    return app.findRecordById(collection, String(id || ""));
  } catch (_) {
    return null;
  }
}

/// An organization people share; private libraries are not to be found.
function organization(app, id) {
  const org = find(app, "organizations", id);
  if (!org || org.getBool("personal") || org.getBool("purged")) throw new NotFoundError("Unknown organization.");
  return org;
}

/// Rows of a query, as plain objects.
function rows(app, sql, shape, bind) {
  const list = arrayOf(new DynamicModel(shape));
  app.db().newQuery(sql).bind(bind || {}).all(list);
  return Array.from(list, (r) => Object.fromEntries(Object.keys(shape).map((k) => [k, r[k]])));
}

function groupBy(list, key) {
  const out = {};
  for (const x of list) (out[x[key]] = out[x[key]] || []).push(x);
  return out;
}

/// Saves with the operator as who did it, for the log.
function saveAs(e, app, record) {
  lib("audit").during({ app, auth: e.auth, record }, () => app.save(record));
}

// --- what is there -------------------------------------------------------------

function summary(app, org, found) {
  const own = org.getInt("storage_limit_mb");
  return {
    id: org.id,
    name: org.getString("name"),
    created: org.getString("created"),
    deletedAt: org.getBool("deleted") ? org.getString("deleted_at") : "",
    groups: Number((found.groups[org.id] || [{ n: 0 }])[0].n),
    people: Number((found.people[org.id] || [{ n: 0 }])[0].n),
    admins: (found.admins[org.id] || []).map((a) => ({ id: a.id, name: a.name, email: a.email })),
    usedBytes: lib("storage").usage(app, org.id).used,
    limitBytes: lib("storage").limitBytes(app, org.id),
    limitMb: own > 0 ? own : null,
    copies: org.getString("copies"),
    privateLibraries: org.getBool("private_libraries"),
    guestSets: org.getBool("guest_sets"),
  };
}

function lookUp(app) {
  return {
    groups: groupBy(rows(app, "SELECT organization, COUNT(*) AS n FROM bands WHERE deleted = FALSE GROUP BY organization",
      { organization: "", n: 0 }), "organization"),
    people: groupBy(rows(app, "SELECT organization, COUNT(*) AS n FROM org_memberships WHERE deleted = FALSE GROUP BY organization",
      { organization: "", n: 0 }), "organization"),
    admins: groupBy(rows(app,
      "SELECT m.organization, u.id, u.name, u.email FROM org_memberships m JOIN users u ON u.id = m.user " +
        "WHERE m.deleted = FALSE AND m.role = 'admin' ORDER BY u.name COLLATE NOCASE",
      { organization: "", id: "", name: "", email: "" }), "organization"),
  };
}

/// GET /api/ssc/operator/organizations: all of them, the closed ones that can
/// still be restored, and the links for new ones nobody has used yet.
function list(e) {
  const app = e.app;
  const found = lookUp(app);
  const all = app.findRecordsByFilter("organizations", "personal = false && purged = false", "name", 0, 0);
  const invites = lib("invites");
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, {
    organizations: all.map((org) => summary(app, org, found)),
    invitations: app
      .findRecordsByFilter("invites", "organization = '' && founder_name != '' && revoked = false && used_by = ''", "-created", 0, 0)
      .filter((i) => invites.status(i) === "valid")
      .map((i) => ({ id: i.id, name: i.getString("founder_name"), expires: i.getString("expires") })),
    rules: {
      copies: lib("copies").mode(app),
      privateLibraries: lib("private").settings(app).mode,
      guestSets: lib("guest_sets").mode(app),
    },
    registration: lib("registration").mode(),
    retentionDays: lib("trash").RETENTION_DAYS,
  });
}

/// GET /api/ssc/operator/organizations/{id}: its groups and people.
function show(e) {
  const app = e.app;
  const org = organization(app, e.request.pathValue("id"));
  const bind = { org: org.id };
  const groups = rows(app,
    "SELECT b.id, b.name, b.kind, " +
      "(SELECT COUNT(*) FROM memberships m WHERE m.band = b.id AND m.deleted = FALSE) AS people " +
      "FROM bands b WHERE b.organization = {:org} AND b.deleted = FALSE ORDER BY b.name COLLATE NOCASE",
    { id: "", name: "", kind: "", people: 0 }, bind);
  const inGroups = groupBy(rows(app,
    "SELECT m.user, b.name, m.role FROM memberships m JOIN bands b ON b.id = m.band " +
      "WHERE b.organization = {:org} AND b.deleted = FALSE AND m.deleted = FALSE ORDER BY b.name COLLATE NOCASE",
    { user: "", name: "", role: "" }, bind), "user");
  const people = rows(app,
    "SELECT u.id, u.name, u.email, m.role FROM org_memberships m JOIN users u ON u.id = m.user " +
      "WHERE m.organization = {:org} AND m.deleted = FALSE ORDER BY u.name COLLATE NOCASE",
    { id: "", name: "", email: "", role: "" }, bind);
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, {
    ...summary(app, org, lookUp(app)),
    groupList: groups.map((g) => ({ ...g, people: Number(g.people) })),
    peopleList: people.map((p) => ({
      ...p,
      groups: (inGroups[p.id] || []).map((g) => ({ name: g.name, role: g.role })),
    })),
  });
}

/// GET /api/ssc/operator/accounts?search=…&page=…
function accounts(e) {
  const app = e.app;
  const query = e.request.url.query();
  const search = String(query.get("search") || "").trim().substring(0, 100).toLowerCase();
  const page = Math.max(1, Math.floor(Number(query.get("page"))) || 1);
  // Not LIKE: its wildcards would have to be escaped.
  const where = "({:q} = '' OR instr(lower(name), {:q}) > 0 OR instr(lower(email), {:q}) > 0)";
  const total = Number(rows(app, `SELECT COUNT(*) AS n FROM users WHERE ${where}`, { n: 0 }, { q: search })[0].n);
  const found = rows(app,
    `SELECT id, name, email, verified, created FROM users WHERE ${where} ` +
      `ORDER BY name COLLATE NOCASE, id LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`,
    { id: "", name: "", email: "", verified: false, created: "" }, { q: search });
  const roles = groupBy(rows(app,
    "SELECT m.user, o.id AS org, o.name, m.role FROM org_memberships m JOIN organizations o ON o.id = m.organization " +
      "WHERE m.deleted = FALSE AND o.deleted = FALSE AND o.personal = FALSE ORDER BY o.name COLLATE NOCASE",
    { user: "", org: "", name: "", role: "" }), "user");
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, {
    total,
    page,
    perPage: PAGE,
    accounts: found.map((a) => ({
      ...a,
      verified: !!a.verified,
      organizations: (roles[a.id] || []).map((r) => ({ id: r.org, name: r.name, role: r.role })),
    })),
  });
}

// --- what can be done -----------------------------------------------------------

function nameOf(body) {
  const name = lib("names").clean(String(body.name || ""));
  if (!name) throw invalid("name", "validation_required", "Cannot be blank.");
  if (name.length > 200) throw invalid("name", "validation_max_text_constraint", "At most 200 characters.");
  return name;
}

function accountByEmail(app, email) {
  try {
    return app.findAuthRecordByEmail("users", String(email || "").trim());
  } catch (_) {
    throw invalid("email", "no_account", "There is no account with this address.");
  }
}

/// A new organization: with an account that is there as its admin, or as a
/// link that makes whoever opens it the admin.
function create(e, body) {
  const name = nameOf(body);
  if (!String(body.email || "").trim()) {
    const made = lib("invites").createFounder(e.app, name, lib("invites").baseUrl(e.app));
    return { invitation: { id: made.id, name, url: made.url, expires: made.expires } };
  }
  const user = accountByEmail(e.app, body.email);
  const org = new Record(e.app.findCollectionByNameOrId("organizations"));
  e.app.runInTransaction((txApp) => {
    org.set("name", name);
    // The hooks make this person its admin.
    org.set("updated_by", user.id);
    txApp.save(org);
    lib("audit").add(txApp, {
      organization: org.id, actor: "operator", action: "member_added", person: user.id,
      details: { scope: "organization", role: "admin" },
    });
  });
  return { id: org.id };
}

/// Name, space and rules; what is not sent stays.
function save(e, body) {
  const org = organization(e.app, body.id);
  open(org);
  if (body.name !== undefined) org.set("name", nameOf(body));
  if (body.limit_mb !== undefined) {
    // Empty: what the server gives everybody.
    const n = body.limit_mb === null || body.limit_mb === "" ? 0 : Number(body.limit_mb);
    if (!Number.isInteger(n) || n < 0 || n > MAX_LIMIT_MB) {
      throw invalid("limit_mb", "invalid_limit", `A whole number from 1 to ${MAX_LIMIT_MB}.`);
    }
    org.set("storage_limit_mb", n);
  }
  if (body.copies !== undefined) {
    if (!["", "yes", "no"].includes(body.copies)) throw invalid("copies", "invalid_mode", "Not yes, no or empty.");
    org.set("copies", body.copies);
  }
  for (const rule of ["private_libraries", "guest_sets"]) {
    if (body[rule] !== undefined) org.set(rule, body[rule] === true);
  }
  org.set("updated_by", "");
  saveAs(e, e.app, org);
  return { id: org.id };
}

function open(org) {
  if (org.getBool("deleted")) throw invalid("id", "closed", "The organization is closed.");
}

/// The role of a person in an organization; `remove` takes them out, an
/// address instead of an id takes somebody in who has an account.
function role(e, body) {
  const org = organization(e.app, body.id);
  open(org);
  const removing = body.role === "remove";
  if (!removing && !ROLES.includes(body.role)) throw invalid("role", "invalid_role", "Unknown role.");
  const user = body.user ? find(e.app, "users", body.user) : accountByEmail(e.app, body.email);
  if (!user) throw new NotFoundError("Unknown account.");
  e.app.runInTransaction((txApp) => {
    let membership = null;
    try {
      membership = txApp.findFirstRecordByFilter(
        "org_memberships", "user = {:user} && organization = {:org}", { user: user.id, org: org.id });
    } catch (_) {
      membership = null;
    }
    if (removing) {
      if (!membership || membership.getBool("deleted")) return;
      membership.set("deleted", true);
    } else {
      if (!membership) {
        membership = new Record(txApp.findCollectionByNameOrId("org_memberships"));
        membership.set("user", user.id);
        membership.set("organization", org.id);
      }
      membership.set("role", body.role);
      membership.set("deleted", false);
    }
    membership.set("updated_by", "");
    saveAs(e, txApp, membership);
  });
  return { id: org.id };
}

/// Closing keeps everything for 30 days; restoring brings it back; purging
/// deletes a closed organization for good and needs its name.
function close(e, body) {
  const org = organization(e.app, body.id);
  if (org.getBool("deleted")) return { id: org.id };
  org.set("deleted", true);
  org.set("deleted_at", new DateTime());
  org.set("updated_by", "");
  e.app.runInTransaction((txApp) => saveAs(e, txApp, org));
  return { id: org.id };
}

function restore(e, body) {
  const org = organization(e.app, body.id);
  if (!org.getBool("deleted")) return { id: org.id };
  org.set("deleted", false);
  org.set("updated_by", "");
  e.app.runInTransaction((txApp) => saveAs(e, txApp, org));
  return { id: org.id };
}

function purge(e, body) {
  const org = organization(e.app, body.id);
  if (!org.getBool("deleted")) throw invalid("id", "not_closed", "Close the organization first.");
  if (String(body.confirm || "").trim() !== org.getString("name").trim()) {
    throw invalid("confirm", "confirm_missing", "The name does not match.");
  }
  lib("organizations").purge(e.app, org);
  return {};
}

/// The link of a new organization once more, or taking it back.
function invitation(e, body) {
  const invites = lib("invites");
  const invite = find(e.app, "invites", body.id);
  if (!invite || !invites.isFounder(invite)) throw new NotFoundError("Unknown invitation.");
  if (body.revoke === true) {
    invite.set("revoked", true);
    e.app.save(invite);
    return {};
  }
  const token = invites.status(invite) === "valid" ? invites.storedToken(invite) : "";
  if (!token) throw invalid("id", "not_stored", "This link cannot be shown any more.");
  return { url: `${invites.baseUrl(e.app)}/invite/${token}`, expires: invite.getString("expires") };
}

/// A link with which one person sets a new password, for servers without mail
/// and for those who do not get theirs. It is only shown to the operator.
function passwordLink(e, body) {
  const user = find(e.app, "users", body.id);
  if (!user) throw new NotFoundError("Unknown account.");
  return {
    url: `${lib("invites").baseUrl(e.app)}/reset-password/${user.newPasswordResetToken()}`,
    minutes: Math.round(user.collection().passwordResetToken.duration / 60),
  };
}

const ACTIONS = {
  "organization-create": create,
  "organization-save": save,
  "organization-role": role,
  "organization-close": close,
  "organization-restore": restore,
  "organization-purge": purge,
  "organization-invitation": invitation,
  "password-link": passwordLink,
};

/// Runs [action] of POST /api/ssc/operator/{action}; null when it is not one
/// of these.
function act(e, action) {
  if (!Object.prototype.hasOwnProperty.call(ACTIONS, action)) return null;
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, ACTIONS[action](e, e.requestInfo().body || {}));
}

module.exports = { ACTIONS: Object.keys(ACTIONS), list, show, accounts, act };
