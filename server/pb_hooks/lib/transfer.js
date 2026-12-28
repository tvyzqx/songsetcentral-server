/// <reference path="../../pb_data/types.d.ts" />

// Takes a whole organization out of one server and into another: groups,
// songs with files, versions, sets, dates, memberships and people. Run by the
// operators of both servers (commands org-export, org-import).
//
// The file is a plain .tar:
//   export.json      what it is, who belongs to it, how much is in it
//   rows/<table>     one record per line, as JSON
//   files/<n>        the stored files
//   files.json       which file belongs to which record, with checksums
//
// Not in it: passwords (people choose a new one), invitations, keys and the
// log. The import is all or nothing and never touches what is there already:
// a single id that exists makes it stop before anything is written.

const FORMAT = 1;
const PAGE = 200;
const SKIP = ["users", "invites", "read_keys", "audit_log", "org_requests", "calendar_links", "stage_sessions", "guest_sets"];
// Belongs to a person, but is part of what the group does.
const SHARED = ["org_memberships", "memberships", "event_replies", "poll_answers", "post_reads"];

const quote = (name) => `[[${name}]]`;

function rowsOf(app, sql, bind) {
  const list = arrayOf(new DynamicModel({ j: "" }));
  app.db().newQuery(sql).bind(bind).all(list);
  return list.map((r) => r.j);
}

function count(app, sql, bind) {
  const row = new DynamicModel({ n: 0 });
  app.db().newQuery(sql).bind(bind || {}).one(row);
  return Number(row.n);
}

/// The collections with records of an organization, each with the condition
/// that finds them; parents before children.
function tables(app, withPrivate) {
  const users = app.findCollectionByNameOrId("users");
  const bands = "SELECT id FROM bands WHERE organization = {:org}";
  const songs = "SELECT id FROM songs WHERE organization = {:org}";
  const versions = `SELECT id FROM song_versions WHERE band IN (${bands})`;
  const list = [{ name: "organizations", where: "id = {:org}" }];
  for (const c of app.findAllCollections()) {
    if (c.type === "view" || c.system || c.name === "organizations" || SKIP.indexOf(c.name) >= 0) continue;
    const has = (name) => !!c.fields.getByName(name);
    const isPrivate = SHARED.indexOf(c.name) < 0 &&
      Array.from(c.fields).some((f) => f.type() === "relation" && f.collectionId === users.id && f.cascadeDelete);
    if (isPrivate && !withPrivate) continue;
    const where = has("organization") ? "organization = {:org}"
      : has("band") ? `band IN (${bands})`
      : has("song") ? `song IN (${songs})`
      : has("version") ? `version IN (${versions})` : "";
    if (where) list.push({ name: c.name, where });
  }
  const first = ["organizations", "bands", "songs", "song_versions"];
  const rank = (t) => (first.indexOf(t.name) + 1 || first.length + 1);
  return list.sort((a, b) => rank(a) - rank(b) || (a.name < b.name ? -1 : 1));
}

// --- the .tar --------------------------------------------------------------

function header(name, size) {
  const octal = (n, length) => n.toString(8).padStart(length - 1, "0") + "\0";
  const put = (text, length) => text + "\0".repeat(length - text.length);
  const before = put(name, 100) + octal(0o600, 8) + octal(0, 8) + octal(0, 8) + octal(size, 12) +
    octal(Math.floor(Date.now() / 1000), 12);
  const after = "0" + "\0".repeat(100) + "ustar\0" + "00" + "\0".repeat(247);
  let sum = 8 * 32;
  for (const part of [before, after]) for (let i = 0; i < part.length; i++) sum += part.charCodeAt(i);
  return before + sum.toString(8).padStart(6, "0") + "\0 " + after;
}

const padding = (size) => "\0".repeat((512 - (size % 512)) % 512);

function byteLength(text) {
  return toBytes(text).length;
}

function addText(out, name, text) {
  const size = byteLength(text);
  out.writeString(header(name, size));
  out.writeString(text);
  out.writeString(padding(size));
}

/// The entries of the archive: {name: {offset, size}}.
function readIndex(file, length) {
  const index = {};
  for (let at = 0; at + 512 <= length;) {
    file.seek(at, 0);
    const head = readerToString(file, 512);
    if (head.charCodeAt(0) === 0) break;
    const name = head.substring(0, 100).split("\0")[0];
    const size = parseInt(head.substring(124, 135), 8);
    if (!/^[a-z0-9_./]+$/.test(name) || !(size >= 0)) throw new Error("This file is not an export of SongSetCentral.");
    if (at + 512 + size > length) throw new Error("The file is incomplete.");
    index[name] = { offset: at + 512, size };
    at += 512 + size + ((512 - (size % 512)) % 512);
  }
  return index;
}

function entryText(file, index, name) {
  const entry = index[name];
  if (!entry) throw new Error(`The file is incomplete: ${name} is missing.`);
  if (entry.size === 0) return "";
  file.seek(entry.offset, 0);
  return toString(toBytes(file, entry.size));
}

function openAt(path, create, body) {
  const root = $os.openRoot($filepath.dir(path));
  try {
    const file = create ? root.create($filepath.base(path)) : root.open($filepath.base(path));
    try {
      return body(file);
    } finally {
      file.close();
    }
  } finally {
    root.close();
  }
}

const hex = (bytes) => Array.from(bytes || []).map((b) => Number(b).toString(16).padStart(2, "0")).join("");

// --- out ---------------------------------------------------------------------

function findOrganization(app, nameOrId) {
  const found = app.findRecordsByFilter(
    "organizations", "deleted = false && (id = {:x} || name = {:x})", "", 3, 0, { x: String(nameOrId || "").trim() },
  );
  if (found.length === 0) throw new Error("There is no organization with this name or id.");
  if (found.length > 1) {
    throw new Error(`Several organizations have this name, use the id: ${found.map((o) => o.id).join(", ")}`);
  }
  if (found[0].getBool("personal")) throw new Error("This is somebody's private library; only its person can take it along.");
  return found[0];
}

/// Writes the organization to [path] (default: next to the backups).
function exportTo(app, nameOrId, path, withPrivate) {
  const org = findOrganization(app, nameOrId);
  const target = path || `${app.dataDir()}/backups/organization-${org.id.substring(0, 8)}-${Date.now()}.tar`;
  if (!path) $os.mkdirAll(`${app.dataDir()}/backups`, 0o700);
  const part = `${target}.part`;
  const bind = { org: org.id };
  const totals = { records: 0, files: 0, missing: 0 };
  const files = app.newFilesystem();
  try {
    // One read transaction: everything is from the same moment.
    app.runInTransaction((txApp) => {
      const list = tables(txApp, withPrivate);
      const people = rowsOf(
        txApp,
        "SELECT json_object('id', id, 'email', email, 'first_name', first_name, 'last_name', last_name, " +
          "'nickname', nickname, 'name', name) AS j FROM users WHERE id IN " +
          "(SELECT user FROM org_memberships WHERE organization = {:org} AND deleted = FALSE)",
        bind,
      ).map((j) => JSON.parse(j));
      const counts = {};
      for (const t of list) counts[t.name] = count(txApp, `SELECT COUNT(*) AS n FROM {{${t.name}}} WHERE ${t.where}`, bind);
      openAt(part, true, (out) => {
        addText(out, "export.json", JSON.stringify({
          product: "songsetcentral", format: FORMAT,
          version: require(`${__hooks}/lib/compat.js`).serverVersion() || "dev",
          created: new Date().toISOString(),
          organization: { id: org.id, name: org.getString("name") },
          revision: count(txApp, "SELECT revision AS n FROM ssc_sync WHERE id = 1"),
          people, counts,
        }));
        const stored = [];
        for (const t of list) {
          const c = txApp.findCollectionByNameOrId(t.name);
          const columns = Array.from(c.fields).map((f) => f.name);
          const json = `json_object(${columns.map((n) => `'${n}', ${quote(n)}`).join(", ")})`;
          const lines = [];
          for (let at = 0; at < counts[t.name]; at += PAGE) {
            for (const j of rowsOf(
              txApp, `SELECT ${json} AS j FROM {{${t.name}}} WHERE ${t.where} ORDER BY id LIMIT ${PAGE} OFFSET ${at}`, bind,
            )) lines.push(j);
          }
          addText(out, `rows/${t.name}`, lines.join("\n"));
          totals.records += lines.length;
          for (const field of c.fields) {
            if (field.type() !== "file") continue;
            for (const line of lines) {
              const row = JSON.parse(line);
              const value = row[field.name];
              if (!value) continue;
              const names = field.maxSelect > 1 ? JSON.parse(value) : [value];
              for (const name of names) stored.push({ collection: t.name, id: row.id, name, key: `${c.id}/${row.id}/${name}` });
            }
          }
        }
        const written = [];
        for (const f of stored) {
          if (!files.exists(f.key)) {
            totals.missing++;
            continue;
          }
          const attributes = files.attributes(f.key);
          const size = Number(attributes.size);
          out.writeString(header(`files/${written.length}`, size));
          const reader = files.getReader(f.key);
          try {
            if (Number(out.readFrom(reader)) !== size) throw new Error(`${f.name} changed while it was read.`);
          } finally {
            reader.close();
          }
          out.writeString(padding(size));
          written.push({ collection: f.collection, id: f.id, name: f.name, md5: hex(attributes.md5) });
          totals.files++;
        }
        addText(out, "files.json", JSON.stringify(written));
        out.writeString("\0".repeat(1024));
        out.sync();
      });
      require(`${__hooks}/lib/audit.js`).add(txApp, { organization: org.id, actor: "operator", action: "exported" });
    });
    $os.rename(part, target);
  } catch (err) {
    try {
      $os.remove(part);
    } catch (_) {
      // Not written yet.
    }
    throw err;
  } finally {
    files.close();
  }
  return { path: target, name: org.getString("name"), ...totals };
}

// --- in ----------------------------------------------------------------------

/// The account for every person of the export: the existing one with the same
/// address, or a new one without a usable password. An existing account whose
/// address was never confirmed could belong to somebody else, so it is only
/// taken when the operator says so.
function accounts(txApp, people, link, result) {
  const users = txApp.findCollectionByNameOrId("users");
  const map = {};
  const open = [];
  for (const person of people) {
    let user = null;
    try {
      user = txApp.findAuthRecordByEmail("users", String(person.email));
    } catch (_) {
      user = null;
    }
    if (user) {
      if (!user.verified() && !link) open.push(person.email);
      map[person.id] = user.id;
      result.linked++;
      continue;
    }
    user = new Record(users);
    const taken = count(txApp, "SELECT COUNT(*) AS n FROM users WHERE id = {:id}", { id: String(person.id) }) > 0;
    if (/^[a-z0-9]{15}$/.test(person.id) && !taken) user.set("id", person.id);
    user.setEmail(String(person.email));
    user.setPassword($security.randomString(40));
    for (const f of ["first_name", "last_name", "nickname", "name"]) user.set(f, person[f] || "");
    txApp.save(user);
    map[person.id] = user.id;
    result.created++;
  }
  if (open.length > 0) {
    throw new Error(
      `These accounts exist here, but nobody confirmed their address: ${open.join(", ")}. ` +
        "If you know that they belong to the same people, add: link-accounts",
    );
  }
  return map;
}

/// Reads the export at [path] into this server.
function importFrom(app, path, link) {
  const result = { name: "", records: 0, files: 0, created: 0, linked: 0, dropped: 0 };
  const uploaded = [];
  const files = app.newFilesystem();
  try {
    openAt(path, false, (file) => {
      const index = readIndex(file, Number($os.stat(path).size()));
      const info = JSON.parse(entryText(file, index, "export.json"));
      if (info.product !== "songsetcentral") throw new Error("This file is not an export of SongSetCentral.");
      if (info.format !== FORMAT) throw new Error("This export is from a newer version. Update this server first.");
      const list = JSON.parse(entryText(file, index, "files.json"));
      const orgId = String(info.organization.id);
      result.name = info.organization.name;

      // Everything is read and checked before the first write.
      const known = tables(app, true).map((t) => t.name);
      const names = Object.keys(info.counts);
      const strange = names.filter((n) => known.indexOf(n) < 0);
      if (strange.length > 0) {
        throw new Error(`This server does not know: ${strange.join(", ")}. Update it to version ${info.version} first.`);
      }
      const rows = {};
      const ids = {};
      for (const name of known.filter((n) => names.indexOf(n) >= 0)) {
        const text = entryText(file, index, `rows/${name}`);
        rows[name] = text ? text.split("\n").map((l) => JSON.parse(l)) : [];
        if (rows[name].length !== info.counts[name]) throw new Error(`The file is incomplete: ${name}.`);
        ids[name] = {};
        for (const row of rows[name]) {
          if (!/^[a-z0-9-]{15,36}$/.test(row.id)) throw new Error(`Not a valid id in ${name}.`);
          ids[name][row.id] = true;
          if (count(app, `SELECT COUNT(*) AS n FROM {{${name}}} WHERE id = {:id}`, { id: row.id }) > 0) {
            throw new Error(
              name === "organizations"
                ? "This organization is on this server already."
                : `A record of the export is on this server already (${name} ${row.id}).`,
            );
          }
        }
      }
      if (rows.organizations.length !== 1 || rows.organizations[0].id !== orgId) {
        throw new Error("This file is not an export of one organization.");
      }

      // Files first, under ids nobody uses yet; removed again if it fails.
      const work = require(`${__hooks}/lib/backup_copies.js`).workDir(app);
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        const entry = index[`files/${i}`];
        if (!entry || !ids[f.collection] || !ids[f.collection][f.id] || !/^[A-Za-z0-9_.-]+$/.test(f.name) || f.name.startsWith(".")) {
          throw new Error("The list of files does not fit the records.");
        }
        const temp = `${work}/import-${i}`;
        const key = `${app.findCollectionByNameOrId(f.collection).id}/${f.id}/${f.name}`;
        try {
          file.seek(entry.offset, 0);
          openAt(temp, true, (out) => {
            for (let left = entry.size; left > 0;) {
              const bytes = toBytes(file, Math.min(left, 4 * 1024 * 1024));
              if (bytes.length === 0) throw new Error("The file is incomplete.");
              out.write(bytes);
              left -= bytes.length;
            }
          });
          uploaded.push(key);
          files.uploadFile($filesystem.fileFromPath(temp), key);
        } finally {
          $os.remove(temp);
        }
        const md5 = hex(files.attributes(key).md5);
        if (f.md5 && md5 && f.md5 !== md5) throw new Error(`The file ${f.name} is damaged in the export.`);
        result.files++;
      }

      app.runInTransaction((txApp) => {
        const users = txApp.findCollectionByNameOrId("users");
        const people = accounts(txApp, info.people, link, result);
        const add = count(txApp, "SELECT revision AS n FROM ssc_sync WHERE id = 1");
        for (const name of known) {
          if (!rows[name]) continue;
          const collection = txApp.findCollectionByNameOrId(name);
          const fields = Array.from(collection.fields);
          for (const row of rows[name]) {
            if (!prepare(txApp, row, fields, { users: users.id, people, ids, add, orgId })) {
              result.dropped++;
              continue;
            }
            const columns = fields.map((f) => f.name).filter((n) => row[n] !== undefined);
            txApp
              .db()
              .newQuery(
                `INSERT INTO {{${name}}} (${columns.map(quote).join(", ")}) ` +
                  `SELECT ${columns.map((n) => `json_extract({:j}, '$.${n}')`).join(", ")}`,
              )
              .bind({ j: JSON.stringify(row) })
              .execute();
            result.records++;
          }
        }
        txApp.db().newQuery("UPDATE ssc_sync SET revision = {:to} WHERE id = 1")
          .bind({ to: add + Number(info.revision) }).execute();
        const access = require(`${__hooks}/lib/access.js`);
        for (const id of Object.values(people)) access.refresh(txApp, id);
        require(`${__hooks}/lib/audit.js`).add(txApp, { organization: orgId, actor: "operator", action: "imported" });
      });
    });
  } catch (err) {
    for (const key of uploaded) {
      try {
        files.delete(key);
      } catch (_) {
        // The nightly check finds what is left.
      }
    }
    throw err;
  } finally {
    files.close();
  }
  return result;
}

/// Fits a record to this server: people, revisions, and no reference to
/// anything that did not come along. False when the record cannot be.
function prepare(txApp, row, fields, to) {
  for (const field of fields) {
    const value = row[field.name];
    if (value === undefined || value === null || value === "") continue;
    if (field.name === "organization" && value !== to.orgId) return false;
    if (field.type() !== "relation") continue;
    const isUser = field.collectionId === to.users;
    const target = isUser ? "" : txApp.findCollectionByNameOrId(field.collectionId).name;
    const map = (id) => (isUser ? to.people[id] || "" : to.ids[target] && to.ids[target][id] ? id : "");
    if (field.maxSelect > 1) {
      row[field.name] = JSON.stringify(JSON.parse(value).map(map).filter((id) => id));
      continue;
    }
    row[field.name] = map(value);
    if (row[field.name] === "" && (field.required || field.cascadeDelete)) return false;
  }
  for (const name of ["revision", "content_revision"]) {
    if (Number(row[name]) > 0) row[name] = Number(row[name]) + to.add;
  }
  if (row.field_revs) {
    const revs = JSON.parse(row.field_revs) || {};
    for (const f of Object.keys(revs)) revs[f] = Number(revs[f]) + to.add;
    row.field_revs = JSON.stringify(revs);
  }
  return true;
}

module.exports = { exportTo, importFrom };
