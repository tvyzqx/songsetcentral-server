/// <reference path="../../pb_data/types.d.ts" />

// A second copy of every backup, away from the data: in a folder (another
// disk, a mounted share of a NAS) and/or an S3 storage. Copies are encrypted
// (lib/crypt.js) unless the operator turns that off.
//
//   SSC_BACKUP_DIR            folder for the copies
//   SSC_BACKUP_S3_ENDPOINT    https://s3.example.org, with _BUCKET, _REGION,
//                             _KEY, _SECRET and, if wanted, _PREFIX
//   SSC_BACKUP_ENCRYPT        on (default) or off
//   SSC_BACKUP_KEY            the key; without it the server makes one at the
//                             first copy and keeps it in the key directory
//   SSC_BACKUP_COPY_KEEP      copies kept per target (30)
//
// A copy that fails never spoils the backup itself: it is noted for the
// operator's page and tried again every hour.

const KEY_FILE = "backup.key";
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const DEFAULT_KEEP = 30;
const WORK = ".work";
const STATE = "backup_copy";

const env = (name) => ($os.getenv(name) || "").trim();

function keys() {
  return require(`${__hooks}/lib/keys.js`);
}

function state() {
  return require(`${__hooks}/lib/state.js`);
}

function encrypts() {
  const raw = env("SSC_BACKUP_ENCRYPT").toLowerCase();
  if (raw === "" || raw === "on") return true;
  if (raw === "off") return false;
  throw new Error(`SSC_BACKUP_ENCRYPT must be "on" or "off", not "${raw}".`);
}

function keep() {
  const raw = env("SSC_BACKUP_COPY_KEEP");
  if (raw === "") return DEFAULT_KEEP;
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new Error(`SSC_BACKUP_COPY_KEEP must be a whole number of at least 1, not "${raw}".`);
  }
  return Number(raw);
}

/// The key as it is used: capitals without separators.
function normalize(key) {
  return String(key || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function grouped(key) {
  return key.replace(/(.{5})(?=.)/g, "$1-");
}

/// The backup key, or "" when there is none yet.
function key() {
  return normalize(env("SSC_BACKUP_KEY") || keys().read(KEY_FILE));
}

function ensureKey() {
  if (key()) return key();
  keys().write(KEY_FILE, grouped($security.randomStringWithAlphabet(40, ALPHABET)));
  console.log(
    "A key for the encrypted backup copies was made. Keep it somewhere else, too: without it the copies " +
      "are worthless. It is shown by the command backup-key.",
  );
  return key();
}

/// Takes over the key of another computer (move, emergency).
function saveKey(value) {
  const clean = normalize(value);
  if (clean.length < 16) throw new Error("The backup key has at least 16 letters and digits.");
  keys().write(KEY_FILE, grouped(clean));
}

/// Which key a copy needs, without telling anything about the key.
function keyMark(secret) {
  return $security.sha256(`ssc-backup-mark:${secret}`).substring(0, 6);
}

/// The configured targets; throws when a setting is incomplete.
function targets() {
  const list = [];
  const dir = env("SSC_BACKUP_DIR").replace(/(.)[/\\]+$/, "$1");
  if (dir) list.push(folder(dir));
  const endpoint = env("SSC_BACKUP_S3_ENDPOINT");
  if (endpoint || env("SSC_BACKUP_S3_BUCKET")) {
    for (const name of ["ENDPOINT", "BUCKET", "KEY", "SECRET"]) {
      if (!env(`SSC_BACKUP_S3_${name}`)) throw new Error(`SSC_BACKUP_S3_${name} is missing.`);
    }
    if (!/^https?:\/\/[^\s/]+$/.test(endpoint.replace(/\/+$/, ""))) {
      throw new Error("SSC_BACKUP_S3_ENDPOINT must be an address like https://s3.example.org.");
    }
    list.push(s3(endpoint.replace(/\/+$/, "")));
  }
  return list;
}

function folder(dir) {
  return {
    kind: "folder",
    name: dir,
    put: (path, name) => {
      // The folder must be there: a share that is not mounted would
      // otherwise fill the server's own disk.
      if (!$os.stat(dir).isDir()) throw new Error(`${dir} is no folder.`);
      copyFile(path, `${dir}/${name}.part`);
      $os.rename(`${dir}/${name}.part`, `${dir}/${name}`);
    },
    list: () =>
      $os.readDir(dir)
        .filter((entry) => !entry.isDir())
        .map((entry) => ({ name: entry.name(), size: Number(entry.info().size()) })),
    fetch: (name, path) => copyFile(`${dir}/${name}`, path),
    remove: (name) => $os.remove(`${dir}/${name}`),
  };
}

function s3(endpoint) {
  const prefix = env("SSC_BACKUP_S3_PREFIX").replace(/^\/+|\/+$/g, "");
  const at = (name) => (prefix ? `${prefix}/${name}` : name);
  const open = (body) => {
    const fs = $filesystem.s3(
      env("SSC_BACKUP_S3_BUCKET"),
      env("SSC_BACKUP_S3_REGION") || "us-east-1",
      endpoint,
      env("SSC_BACKUP_S3_KEY"),
      env("SSC_BACKUP_S3_SECRET"),
      true,
    );
    try {
      return body(fs);
    } finally {
      fs.close();
    }
  };
  return {
    kind: "s3",
    name: [endpoint.replace(/^https?:\/\//, ""), env("SSC_BACKUP_S3_BUCKET"), prefix].filter((x) => x).join("/"),
    put: (path, name) => open((fs) => fs.uploadFile($filesystem.fileFromPath(path), at(name))),
    list: () =>
      open((fs) =>
        fs.list(prefix ? `${prefix}/` : "").map((o) => ({
          name: String(o.key).substring(prefix ? prefix.length + 1 : 0),
          size: Number(o.size),
        }))),
    fetch: (name, path) =>
      open((fs) => {
        const reader = fs.getReader(at(name));
        try {
          writeFrom(reader, path);
        } finally {
          reader.close();
        }
      }),
    remove: (name) => open((fs) => fs.delete(at(name))),
  };
}

function writeFrom(reader, path) {
  const root = $os.openRoot($filepath.dir(path));
  try {
    const out = root.create($filepath.base(path));
    try {
      out.readFrom(reader);
      out.sync();
    } finally {
      out.close();
    }
  } finally {
    root.close();
  }
}

function copyFile(from, to) {
  const root = $os.openRoot($filepath.dir(from));
  try {
    const input = root.open($filepath.base(from));
    try {
      writeFrom(input, to);
    } finally {
      input.close();
    }
  } finally {
    root.close();
  }
}

/// The name of a copy: ssc-<mark of the key>-<backup>.zip[.ssc]
function copyName(file, secret) {
  return `ssc-${secret ? keyMark(secret) : "plain0"}-${file}${secret ? ".ssc" : ""}`;
}

const COPY = /^ssc-([0-9a-z]{6})-(.+\.zip)(\.ssc)?$/;

function workDir(app) {
  const dir = `${app.dataDir()}/backups/${WORK}`;
  $os.mkdirAll(dir, 0o700);
  return dir;
}

/// Copies the backup [file] to every target and removes copies that are too
/// many. Returns the result as it is stored; never throws.
function copy(app, file) {
  const result = { at: new Date().toISOString(), backup: file, encrypted: true, targets: [] };
  let list = [];
  try {
    list = targets();
    if (list.length === 0) return null;
    result.encrypted = encrypts();
    const max = keep();
    const source = `${app.dataDir()}/backups/${file}`;
    const secret = result.encrypted ? ensureKey() : "";
    const name = copyName(file, secret);
    let path = source;
    if (secret) {
      path = `${workDir(app)}/${name}`;
      require(`${__hooks}/lib/crypt.js`).encryptFile(source, path, secret);
    }
    try {
      for (const target of list) {
        const entry = { kind: target.kind, name: target.name, ok: true, error: "" };
        try {
          target.put(path, name);
          prune(target, secret, max);
        } catch (err) {
          entry.ok = false;
          entry.error = clean(err);
        }
        result.targets.push(entry);
      }
    } finally {
      if (secret) $os.remove(path);
    }
  } catch (err) {
    result.targets = [{ kind: "", name: "", ok: false, error: clean(err) }];
  }
  result.ok = result.targets.every((t) => t.ok);
  for (const t of result.targets) {
    if (!t.ok) console.error(`The backup ${file} was not copied to ${t.name || "the second place"}: ${t.error}`);
  }
  state().note(app, STATE, result);
  return result;
}

/// An error without the credentials of S3 in it.
function clean(err) {
  let text = String(err).replace(/^GoError: /, "").substring(0, 300);
  for (const name of ["SSC_BACKUP_S3_KEY", "SSC_BACKUP_S3_SECRET", "SSC_BACKUP_KEY"]) {
    if (env(name)) text = text.split(env(name)).join("…");
  }
  return text;
}

/// Keeps the newest [max] copies made with this key; files of others in the
/// same place are never touched.
function prune(target, secret, max) {
  const mark = secret ? keyMark(secret) : "plain0";
  const mine = target
    .list()
    .map((f) => f.name)
    .filter((name) => {
      const m = COPY.exec(name);
      return m && m[1] === mark && !!m[3] === !!secret;
    });
  // By the time in the name; names without one (chosen by hand) count as old.
  const time = (name) => (/(\d{8}_?\d{6})/.exec(name.replace(/-/g, "")) || ["", "0"])[1].replace("_", "");
  mine.sort((a, b) => (time(a) < time(b) ? 1 : time(a) > time(b) ? -1 : 0));
  for (const name of mine.slice(max)) target.remove(name);
}

/// Leaves the copy of [file] to [retry], so nobody waits for it.
function later(app, file) {
  if (targets().length === 0) return;
  state().note(app, STATE, { at: new Date().toISOString(), backup: file, pending: true, ok: false, targets: [] });
}

/// Every ten minutes: makes the copy that waits; one that failed is tried
/// again after an hour.
function retry(app) {
  const last = state().get(app, STATE);
  if (!last || last.ok !== false || !last.backup) return;
  if (!last.pending && Date.now() - new Date(last.at).getTime() < 55 * 60 * 1000) return;
  try {
    $os.stat(`${app.dataDir()}/backups/${last.backup}`);
  } catch (_) {
    return; // Pruned meanwhile; the next backup is copied.
  }
  copy(app, last.backup);
}

/// The copies in all targets: [{target, name, backup, size}].
function all() {
  const found = [];
  for (const target of targets()) {
    for (const f of target.list()) {
      const m = COPY.exec(f.name);
      if (m) found.push({ target, name: f.name, backup: m[2], encrypted: !!m[3], size: f.size });
    }
  }
  return found;
}

/// Puts a copy into the backups directory, decrypted: [name] is the backup's
/// or the copy's name. Returns the name of the backup, or "" when no target
/// has it.
function fetch(app, name) {
  const wanted = String(name).toLowerCase();
  const hits = all().filter((c) =>
    [c.name, c.backup, c.backup.replace(/\.zip$/, "")].some((n) => n.toLowerCase() === wanted));
  if (hits.length === 0) return "";
  let problem = null;
  for (const hit of hits) {
    const temp = `${workDir(app)}/${hit.name}`;
    try {
      hit.target.fetch(hit.name, temp);
      return open(app, temp, hit.backup);
    } catch (err) {
      problem = err;
    } finally {
      try {
        $os.remove(temp);
      } catch (_) {
        // Moved already.
      }
    }
  }
  throw problem;
}

/// Puts the file at [path] (encrypted or not) into the backups directory
/// under [backup].
function open(app, path, backup) {
  const crypt = require(`${__hooks}/lib/crypt.js`);
  const dir = `${app.dataDir()}/backups`;
  $os.mkdirAll(dir, 0o700);
  const part = `${workDir(app)}/open.zip`;
  if (crypt.isEncrypted(path)) {
    if (!key()) throw new Error("This copy is encrypted; set its key first: backup-key set <key>");
    crypt.decryptFile(path, part, key());
  } else {
    copyFile(path, part);
  }
  $os.rename(part, `${dir}/${backup}`);
  return backup;
}

module.exports = {
  STATE, COPY, targets, encrypts, keep, key, grouped, saveKey, keyMark, copy, later, retry, all, fetch, open, workDir,
};
