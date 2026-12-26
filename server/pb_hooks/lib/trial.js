/// <reference path="../../pb_data/types.d.ts" />

// The trial restore: the newest backup, taken from the second place when
// there is one, is really put back into an empty directory next to the
// backups and checked there with the same commands people use in an
// emergency. The running server is not touched.

const STATE = "trial_restore";
const DIR = ".trial";
const DEFAULT_CRON = "41 4 * * 0";

function cron() {
  const raw = ($os.getenv("SSC_BACKUP_TEST_CRON") || "").trim();
  return raw === "" ? DEFAULT_CRON : raw === "off" ? "" : raw;
}

/// The value of a flag this process was started with, or [fallback].
function flag(name, fallback) {
  const args = $os.args;
  for (let i = 1; i < args.length; i++) {
    if (args[i] === `--${name}` && i + 1 < args.length) return args[i + 1];
    if (args[i].startsWith(`--${name}=`)) return args[i].substring(name.length + 3);
  }
  return fallback;
}

/// Runs a command of this very program on the data in [dir].
function command(dir, args) {
  const cmd = $os.cmd(
    $os.args[0],
    ...args,
    "--dev=false",
    `--dir=${dir}`,
    `--hooksDir=${__hooks}`,
    "--hooksWatch=false",
    `--migrationsDir=${flag("migrationsDir", `${__hooks}/../pb_migrations`)}`,
    `--encryptionEnv=${flag("encryptionEnv", "")}`,
  );
  // Its own key directory: nothing of the running server may change.
  cmd.env = Array.from(cmd.environ()).concat([`SSC_KEY_DIR=${dir}/keys`, "SSC_TRIAL=1"]);
  let output = "";
  try {
    output = toString(cmd.combinedOutput());
  } catch (err) {
    throw new Error(`${args[0]}: ${err}`);
  }
  return output;
}

function newest(app) {
  const dir = `${app.dataDir()}/backups`;
  let best = null;
  for (const entry of $os.readDir(dir)) {
    if (entry.isDir() || !entry.name().endsWith(".zip")) continue;
    const at = entry.info().modTime().unixMilli();
    if (!best || at > best.at) best = { name: entry.name(), at };
  }
  return best ? best.name : "";
}

/// Tries [name] (default: the newest backup). Returns and stores
/// {at, ok, backup, from, counts, findings, error}.
function run(app, name) {
  const copies = require(`${__hooks}/lib/backup_copies.js`);
  const base = `${app.dataDir()}/backups/${DIR}`;
  const result = { at: new Date().toISOString(), ok: false, backup: "", from: "", counts: null, findings: 0, error: "" };
  $os.removeAll(base);
  try {
    const backup = name || newest(app);
    if (!backup) throw new Error("There is no backup yet.");
    result.backup = backup;
    // The trial must not take the room the running server needs.
    const free = require(`${__hooks}/lib/disk.js`).free(app.dataDir());
    const size = Number($os.stat(`${app.dataDir()}/backups/${backup}`).size());
    if (free !== null && free < 3 * size + 200 * 1024 * 1024) {
      throw new Error(`Not enough free disk space for a trial (${Math.floor(free / 1048576)} MB).`);
    }
    $os.mkdirAll(`${base}/backups`, 0o700);
    // From the second place when it has this backup: that is the one that
    // counts when the computer is gone.
    let hit = null;
    try {
      hit = copies.all().filter((c) => c.backup === backup)[0] || null;
    } catch (err) {
      result.error = String(err);
    }
    const file = `${base}/backups/trial.zip`;
    if (hit) {
      result.from = hit.target.name;
      const temp = `${base}/copy`;
      hit.target.fetch(hit.name, temp);
      if (hit.encrypted) {
        require(`${__hooks}/lib/crypt.js`).decryptFile(temp, file, copies.key());
        $os.remove(temp);
      } else {
        $os.rename(temp, file);
      }
    } else {
      // A second name for the same file; PocketBase only reads it.
      const root = $os.openRoot(`${app.dataDir()}/backups`);
      try {
        root.link(backup, `${DIR}/backups/trial.zip`);
      } finally {
        root.close();
      }
    }
    command(base, ["restore", "trial"]);
    // A backup of an older version gets the changes a start would make.
    command(base, ["migrate", "up"]);
    const text = command(base, ["check", "json"]);
    const line = text.split("\n").filter((l) => l.indexOf('{"counts"') >= 0)[0];
    if (!line) throw new Error("The check of the restored data gave no result.");
    const checked = JSON.parse(line.substring(line.indexOf('{"counts"')));
    result.counts = checked.counts;
    result.findings = checked.findings.filter((f) => !f.hint).length;
    const broken = checked.findings.filter((f) => ["database", "missing", "damaged"].indexOf(f.kind) >= 0);
    result.ok = broken.length === 0;
    result.error = broken.length === 0
      ? ""
      : `${broken.length} broken: ${broken.slice(0, 3).map((f) => [f.kind, f.collection, f.id].join(" ")).join("; ")}`;
  } catch (err) {
    result.error = String(err).replace(/^(Error|GoError): /, "").substring(0, 400);
  } finally {
    $os.removeAll(base);
  }
  require(`${__hooks}/lib/state.js`).note(app, STATE, result);
  if (!result.ok) console.error(`The trial restore of ${result.backup || "a backup"} failed: ${result.error}`);
  return result;
}

module.exports = { STATE, cron, run };
