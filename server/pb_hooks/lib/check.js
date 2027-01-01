/// <reference path="../../pb_data/types.d.ts" />

// Checks the stored data: the database file, references that lead nowhere,
// files that are missing, damaged or belong to nothing. Repairs only when
// asked, and only after a backup. Findings name records, never contents.

/// Files younger than this may belong to an upload that is still running.
const YOUNG_MS = 60 * 60 * 1000;

const count = (app, sql, bind) => {
  const row = new DynamicModel({ n: 0 });
  app.db().newQuery(sql).bind(bind || {}).one(row);
  return Number(row.n);
};

const rows = (app, sql, shape, bind) => {
  const list = arrayOf(new DynamicModel(shape));
  app.db().newQuery(sql).bind(bind || {}).all(list);
  return list;
};

function collections(app) {
  return app.findAllCollections().filter((c) => c.type !== "view" && !c.system);
}

/// Everything about the data: {counts, findings, checkedFiles}. With
/// [hashes] every file is read and compared with its checksum.
function scan(app, { hashes = true } = {}) {
  const findings = [];
  integrity(app, findings);
  references(app, findings);
  items(app, findings);
  organizations(app, findings);
  const files = storedFiles(app, findings, hashes);
  const counts = {};
  for (const name of ["users", "organizations", "bands", "songs", "song_versions", "setlists", "events", "attachments"]) {
    counts[name] = count(app, `SELECT COUNT(*) AS n FROM {{${name}}}`);
  }
  counts.files = files;
  return { counts, findings };
}

function integrity(app, findings) {
  const list = arrayOf(new DynamicModel({ integrity_check: "" }));
  app.db().newQuery("PRAGMA integrity_check(20)").all(list);
  for (const row of list) {
    if (row.integrity_check !== "ok") {
      findings.push({ kind: "database", detail: String(row.integrity_check), repair: "" });
    }
  }
}

/// Relations to records that do not exist.
function references(app, findings) {
  const names = {};
  for (const c of app.findAllCollections()) names[c.id] = c.name;
  for (const c of collections(app)) {
    for (const field of c.fields) {
      if (field.type() !== "relation") continue;
      const target = names[field.collectionId];
      if (!target) continue;
      const sql = field.maxSelect > 1
        ? `SELECT t.id AS id, j.value AS ref FROM {{${c.name}}} t, json_each(CASE WHEN json_valid(t.[[${field.name}]]) ` +
          `THEN t.[[${field.name}]] ELSE '[]' END) j LEFT JOIN {{${target}}} x ON x.id = j.value WHERE x.id IS NULL LIMIT 1000`
        : `SELECT t.id AS id, t.[[${field.name}]] AS ref FROM {{${c.name}}} t LEFT JOIN {{${target}}} x ` +
          `ON x.id = t.[[${field.name}]] WHERE t.[[${field.name}]] != '' AND x.id IS NULL LIMIT 1000`;
      for (const row of rows(app, sql, { id: "", ref: "" })) {
        findings.push({
          kind: "reference",
          collection: c.name,
          id: row.id,
          field: field.name,
          target,
          ref: row.ref,
          // As PocketBase would have done it when the target was deleted.
          repair: field.maxSelect <= 1 && (field.required || field.cascadeDelete) ? "delete" : "clear",
        });
      }
    }
  }
}

/// Songs in the items of sets that do not exist at all (deleted ones stay as
/// records and are fine). Only reported: the set keeps the title for people.
function items(app, findings) {
  const sql =
    "SELECT s.id AS id, json_extract(j.value, '$.song') AS ref FROM setlists s, " +
    "json_each(CASE WHEN json_valid(s.items) THEN s.items ELSE '[]' END) j " +
    "LEFT JOIN songs x ON x.id = json_extract(j.value, '$.song') " +
    "WHERE json_type(j.value) = 'object' AND COALESCE(json_extract(j.value, '$.song'), '') != '' " +
    "AND x.id IS NULL LIMIT 1000";
  for (const row of rows(app, sql, { id: "", ref: "" })) {
    findings.push({
      kind: "reference", collection: "setlists", id: row.id, field: "items", target: "songs", ref: row.ref, repair: "",
    });
  }
}

/// Records that connect two organizations; nothing the server writes does.
function organizations(app, findings) {
  const pairs = [
    ["attachments", "SELECT a.id AS id FROM attachments a JOIN songs s ON s.id = a.song WHERE a.organization != s.organization"],
    ["song_shares", "SELECT a.id AS id FROM song_shares a JOIN songs s ON s.id = a.song WHERE a.organization != s.organization"],
    ["song_shares", "SELECT a.id AS id FROM song_shares a JOIN bands b ON b.id = a.band WHERE a.organization != b.organization"],
    ["song_versions", "SELECT v.id AS id FROM song_versions v JOIN songs s ON s.id = v.song JOIN bands b ON b.id = v.band " +
      "WHERE s.organization != b.organization"],
  ];
  for (const [collection, sql] of pairs) {
    for (const row of rows(app, `${sql} LIMIT 1000`, { id: "" })) {
      findings.push({ kind: "organization", collection, id: row.id, repair: "" });
    }
  }
}

function fileInfo(path) {
  try {
    const info = $os.stat(path);
    return info.isDir() ? null : info;
  } catch (_) {
    return null;
  }
}

/// The MD5 PocketBase noted when the file was stored, as hex, or "".
function notedMd5(path) {
  try {
    const attrs = JSON.parse(toString($os.readFile(`${path}.attrs`)));
    const noted = attrs.md5;
    if (!noted) return "";
    return hexOfBase64(noted);
  } catch (_) {
    return "";
  }
}

function hexOfBase64(text) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let bits = 0;
  let n = 0;
  let hex = "";
  for (const c of text.replace(/=+$/, "")) {
    bits = (bits << 6) | A.indexOf(c);
    n += 6;
    if (n >= 8) {
      n -= 8;
      hex += ((bits >> n) & 255).toString(16).padStart(2, "0");
    }
  }
  return hex;
}

/// All files the records name: [{collection, id, field, name, path, size, sha256}].
function namedFiles(app) {
  const list = [];
  const storage = `${app.dataDir()}/storage`;
  for (const c of collections(app)) {
    for (const field of c.fields) {
      if (field.type() !== "file") continue;
      const has = (name) => !!c.fields.getByName(name);
      // Only the first file field of a record is described by these.
      const size = field.name === "screenshot" && has("screenshot_bytes")
        ? "[[screenshot_bytes]]"
        : field.name === "file" && has("size_bytes") ? "[[size_bytes]]" : "0";
      const sha = field.name === "file" && has("sha256") ? "[[sha256]]" : "''";
      const value = field.maxSelect > 1
        ? `SELECT t.id AS id, j.value AS name, 0 AS size, '' AS sha256 FROM {{${c.name}}} t, json_each(t.[[${field.name}]]) j`
        : `SELECT id, [[${field.name}]] AS name, ${size} AS size, ${sha} AS sha256 FROM {{${c.name}}} WHERE [[${field.name}]] != ''`;
      for (const row of rows(app, value, { id: "", name: "", size: 0, sha256: "" })) {
        list.push({
          collection: c.name,
          id: row.id,
          field: field.name,
          name: row.name,
          path: `${storage}/${c.id}/${row.id}/${row.name}`,
          size: Number(row.size),
          sha256: row.sha256,
        });
      }
    }
  }
  return list;
}

function storedFiles(app, findings, hashes) {
  if (app.settings().s3.enabled) {
    findings.push({ kind: "s3", detail: "Files are in an S3 storage; they were not checked.", repair: "", hint: true });
    return 0;
  }
  const named = namedFiles(app);
  const known = {};
  for (const f of named) {
    known[f.path] = true;
    const info = fileInfo(f.path);
    const at = { collection: f.collection, id: f.id, field: f.field, file: f.name };
    if (!info) {
      findings.push({ kind: "missing", ...at, sha256: f.sha256, repair: "twin" });
      continue;
    }
    const size = Number(info.size());
    if (hashes) {
      const text = toString($os.readFile(f.path));
      const md5 = notedMd5(f.path);
      const damaged =
        (f.sha256 !== "" && $security.sha256(text) !== f.sha256) ||
        (f.sha256 === "" && md5 !== "" && $security.md5(text) !== md5);
      if (damaged) {
        findings.push({ kind: "damaged", ...at, sha256: f.sha256, repair: "twin" });
        continue;
      }
    }
    if (f.size > 0 && f.size !== size) {
      findings.push({ kind: "size", ...at, size, repair: "size" });
    }
  }
  const now = Date.now();
  const storage = `${app.dataDir()}/storage`;
  $filepath.walk(storage, (path, info, err) => {
    if (err || !info || info.isDir()) return null;
    const full = String(path).replace(/\\/g, "/");
    // Attributes and small previews belong to the file beside them.
    const base = full.replace(/\.attrs$/, "").replace(/\/thumbs_([^/]+)\/[^/]+$/, "/$1");
    if (known[base]) return null;
    if (now - info.modTime().unixMilli() < YOUNG_MS) return null;
    findings.push({
      kind: "orphan", file: full.substring(storage.length + 1), size: Number(info.size()), repair: "remove",
    });
    return null;
  });
  return named.length;
}

/// Repairs what can be repaired without losing anything. The backup comes
/// first; without it nothing is touched. Returns {backup, done, left}.
function repair(app, findings) {
  const todo = findings.filter((f) => f.repair);
  const result = { backup: "", done: 0, left: findings.filter((f) => !f.repair && !f.hint).length };
  if (todo.length === 0) return result;
  result.backup = require(`${__hooks}/lib/backups.js`).create(app, `before_repair_${Date.now()}`);
  const storage = `${app.dataDir()}/storage`;
  for (const f of todo) {
    try {
      if (fix(app, storage, f)) result.done++;
      else result.left++;
    } catch (err) {
      console.error(`Not repaired (${f.kind} ${f.collection || ""} ${f.id || f.file}): ${err}`);
      result.left++;
    }
  }
  return result;
}

function fix(app, storage, f) {
  if (f.repair === "remove") {
    $os.remove(`${storage}/${f.file}`);
    // The empty folder of a record that is gone.
    const dir = $filepath.dir(`${storage}/${f.file}`);
    if ($os.readDir(dir).length === 0) $os.remove(dir);
    return true;
  }
  let record = null;
  try {
    record = app.findRecordById(f.collection, f.id);
  } catch (_) {
    return true; // Gone with what was repaired before.
  }
  if (f.repair === "delete") {
    // What it belongs to does not exist, so nobody can see it either.
    app.delete(record);
    return true;
  }
  if (f.repair === "clear") {
    const field = record.collection().fields.getByName(f.field);
    record.set(f.field, field.maxSelect > 1 ? record.getStringSlice(f.field).filter((id) => id !== f.ref) : "");
    app.saveNoValidate(record);
    return true;
  }
  if (f.repair === "size") {
    app.db().newQuery(`UPDATE {{${f.collection}}} SET size_bytes = {:size} WHERE id = {:id}`)
      .bind({ size: f.size, id: f.id }).execute();
    return true;
  }
  if (f.repair === "twin") return copyTwin(app, f, record);
  return false;
}

/// A missing or damaged file that is stored a second time, undamaged, with
/// the same checksum: takes that one.
function copyTwin(app, f, record) {
  if (!f.sha256) return false;
  const path = `${app.dataDir()}/storage/${record.collection().id}/${record.id}/${f.file}`;
  for (const other of namedFiles(app)) {
    if (other.sha256 !== f.sha256 || other.path === path || !fileInfo(other.path)) continue;
    const bytes = $os.readFile(other.path);
    if ($security.sha256(toString(bytes)) !== f.sha256) continue;
    const dir = $filepath.dir(path);
    $os.mkdirAll(dir, 0o755);
    // Not over the damaged file: it could be the same file under two names.
    $os.writeFile(`${path}.part`, bytes, 0o644);
    $os.rename(`${path}.part`, path);
    if (fileInfo(`${other.path}.attrs`)) {
      $os.writeFile(`${path}.attrs`, $os.readFile(`${other.path}.attrs`), 0o644);
    }
    return true;
  }
  return false;
}

const TEXTS = {
  de: {
    checked: (c) => `Geprüft: ${c.users} Konten, ${c.bands} Gruppen, ${c.songs} Stücke, ${c.setlists} Setlisten, ${c.files} Dateien.`,
    fine: "Alles in Ordnung.",
    found: (n) => `${n} Funde.`, repair: "Reparieren (sichert vorher): check repair", restore: "Hier hilft nur eine Sicherung: restore <Name>",
    repaired: (r) => `Repariert: ${r.done}, offen: ${r.left}${r.backup ? `. Sicherung davor: ${r.backup}` : ""}`,
    kinds: {
      database: "Datenbankdatei beschädigt",
      reference: "Verweis führt ins Leere",
      organization: "gehört zu zwei Organisationen",
      missing: "Datei fehlt",
      damaged: "Datei beschädigt",
      size: "falsche Dateigröße vermerkt",
      orphan: "Datei gehört zu nichts",
      s3: "Dateien liegen in S3 und wurden nicht geprüft",
    },
  },
  en: {
    checked: (c) => `Checked: ${c.users} accounts, ${c.bands} groups, ${c.songs} songs, ${c.setlists} sets, ${c.files} files.`,
    fine: "Everything is fine.",
    found: (n) => `${n} findings.`, repair: "Repair (backs up first): check repair", restore: "Only a backup helps here: restore <name>",
    repaired: (r) => `Repaired: ${r.done}, left: ${r.left}${r.backup ? `. Backup before: ${r.backup}` : ""}`,
    kinds: {
      database: "database file damaged",
      reference: "reference leads nowhere",
      organization: "belongs to two organizations",
      missing: "file is missing",
      damaged: "file is damaged",
      size: "wrong file size noted",
      orphan: "file belongs to nothing",
      s3: "files are in S3 and were not checked",
    },
  },
  es: {
    checked: (c) => `Comprobado: ${c.users} cuentas, ${c.bands} grupos, ${c.songs} canciones, ${c.setlists} setlists, ${c.files} archivos.`,
    fine: "Todo en orden.",
    found: (n) => `Hallazgos: ${n}.`, repair: "Reparar (antes hace una copia): check repair", restore: "Aquí solo ayuda una copia de seguridad: restore <nombre>",
    repaired: (r) => `Reparados: ${r.done}, pendientes: ${r.left}${r.backup ? `. Copia anterior: ${r.backup}` : ""}`,
    kinds: {
      database: "archivo de la base de datos dañado",
      reference: "referencia que no lleva a nada",
      organization: "pertenece a dos organizaciones",
      missing: "falta el archivo",
      damaged: "archivo dañado",
      size: "tamaño de archivo mal anotado",
      orphan: "archivo que no pertenece a nada",
      s3: "los archivos están en S3 y no se han comprobado",
    },
  },
  fr: {
    checked: (c) => `Vérifié : ${c.users} comptes, ${c.bands} groupes, ${c.songs} morceaux, ${c.setlists} setlists, ${c.files} fichiers.`,
    fine: "Tout est en ordre.",
    found: (n) => `Anomalies : ${n}.`, repair: "Réparer (avec une sauvegarde avant) : check repair", restore: "Seule une sauvegarde peut aider ici : restore <nom>",
    repaired: (r) => `Réparées : ${r.done}, restantes : ${r.left}${r.backup ? `. Sauvegarde faite avant : ${r.backup}` : ""}`,
    kinds: {
      database: "fichier de la base de données endommagé",
      reference: "référence qui ne mène nulle part",
      organization: "appartient à deux organisations",
      missing: "fichier manquant",
      damaged: "fichier endommagé",
      size: "taille de fichier mal notée",
      orphan: "fichier qui n'appartient à rien",
      s3: "les fichiers sont dans S3 et n'ont pas été vérifiés",
    },
  },
  it: {
    checked: (c) => `Controllati: ${c.users} account, ${c.bands} gruppi, ${c.songs} brani, ${c.setlists} scalette, ${c.files} file.`,
    fine: "Tutto in ordine.",
    found: (n) => `Problemi trovati: ${n}.`, repair: "Riparare (prima fa un backup): check repair", restore: "Qui serve un backup: restore <nome>",
    repaired: (r) => `Riparati: ${r.done}, rimasti: ${r.left}${r.backup ? `. Backup fatto prima: ${r.backup}` : ""}`,
    kinds: {
      database: "file del database danneggiato",
      reference: "riferimento che non porta a nulla",
      organization: "appartiene a due organizzazioni",
      missing: "file mancante",
      damaged: "file danneggiato",
      size: "dimensione del file annotata male",
      orphan: "file che non appartiene a nulla",
      s3: "i file sono in S3 e non sono stati controllati",
    },
  },
};

/// The result for people, as text.
function report(result, lang) {
  const t = TEXTS[lang];
  const lines = [t.checked(result.counts)];
  const real = result.findings.filter((f) => !f.hint);
  for (const f of result.findings.slice(0, 200)) {
    const where = [f.collection, f.id, f.field, f.file || f.ref || f.detail].filter((x) => x).join(" ");
    lines.push(`  - ${t.kinds[f.kind]}: ${where}`);
  }
  if (result.findings.length > 200) lines.push(`  … ${result.findings.length - 200}`);
  if (real.length === 0) {
    lines.push(t.fine);
  } else {
    const n = real.filter((f) => f.repair).length;
    lines.push(`${t.found(real.length)} ${n ? t.repair : t.restore}`);
  }
  return lines.join("\n");
}

/// What repairing did, as text.
function repaired(result, lang) {
  return TEXTS[lang].repaired(result);
}

module.exports = { TEXTS, scan, repair, report, repaired, namedFiles, notedMd5, fileInfo };
