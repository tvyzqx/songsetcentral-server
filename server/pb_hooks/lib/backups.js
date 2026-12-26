/// <reference path="../../pb_data/types.d.ts" />

// Backups beside PocketBase's own daily ones (operations.js): the one before
// an update, made by the server itself, so it works the same with Docker, the
// Linux package, Windows and macOS; and the commands `backup` and `restore`.

const VERSION_FILE = "ssc-version.txt";
const PREFIX = "before_update_";
const KEEP = 3;

function stamp() {
  return new Date().toISOString().replace(/[-:]/g, "").replace("T", "_").substring(0, 15);
}

/// A backup name as PocketBase accepts it, with .zip.
function fileName(name) {
  return String(name).toLowerCase().replace(/\.zip$/, "").replace(/[^a-z0-9_-]+/g, "_") + ".zip";
}

function create(app, name) {
  const file = fileName(name || `manual_${stamp()}`);
  app.createBackup(new Context(), file);
  return file;
}

/// Before the migrations of a new version run: saves the data when another
/// version wrote it. A failure stops the start; the old data is untouched then.
/// Returns the name of the backup, or "".
function beforeUpdate(app) {
  const current = require(`${__hooks}/lib/compat.js`).serverVersion();
  if (!current || current === "dev") return "";
  const path = `${app.dataDir()}/${VERSION_FILE}`;
  let before = "";
  try {
    before = toString($os.readFile(path)).trim();
  } catch (_) {
    before = "";
  }
  if (before === current) return "";
  let file = "";
  if (before !== "") {
    file = create(app, `${PREFIX}${stamp()}_from_${before}`);
    console.log(`Backup before the update from ${before} to ${current}: ${file}`);
    prune(app);
  }
  $os.writeFile(path, `${current}\n`, 0o600);
  return file;
}

/// Keeps the last [KEEP] backups made before updates.
function prune(app) {
  const dir = `${app.dataDir()}/backups`;
  const names = [];
  for (const entry of $os.readDir(dir)) {
    if (entry.name().startsWith(PREFIX) && entry.name().endsWith(".zip")) names.push(entry.name());
  }
  names.sort();
  for (const name of names.slice(0, Math.max(0, names.length - KEEP))) {
    $os.remove(`${dir}/${name}`);
    // PocketBase keeps the file's attributes beside it.
    $os.removeAll(`${dir}/${name}.attrs`);
  }
}

/// All backups here, newest first: [{name, size, at}].
function list(app) {
  let entries = [];
  try {
    entries = $os.readDir(`${app.dataDir()}/backups`);
  } catch (_) {
    return [];
  }
  const found = [];
  for (const entry of entries) {
    if (entry.isDir() || !entry.name().endsWith(".zip")) continue;
    const info = entry.info();
    found.push({ name: entry.name(), size: Number(info.size()), at: info.modTime().unixMilli() });
  }
  return found.sort((a, b) => b.at - a.at);
}

/// After every backup, whoever started it (schedule, command, admin page,
/// update): the second copy, and a new mark for the data (lib/revisions.js).
function created(app, name) {
  const revisions = require(`${__hooks}/lib/revisions.js`);
  // Not for a database that has no table for it yet (before an update).
  if (!require(`${__hooks}/lib/state.js`).ready(app)) return;
  try {
    revisions.renew(app);
  } catch (err) {
    // The backup is made; only this note about it does not fit any more.
    console.error(`The mark of the data was not renewed: ${err}`);
  }
  require(`${__hooks}/lib/backup_copies.js`).copy(app, name);
}

/// Restores the backup [name] from the backups directory. PocketBase puts the
/// files in place and starts the same command again; the marker tells that
/// second run that the work is done.
function restore(app, name) {
  // What was asked for; the second run gets the same words.
  const wanted = fileName(name);
  const marker = `${app.dataDir()}/backups/.restored`;
  let done = "";
  try {
    done = toString($os.readFile(marker)).trim();
  } catch (_) {
    done = "";
  }
  if (done === wanted) {
    $os.remove(marker);
    require(`${__hooks}/lib/revisions.js`).restored(app);
    return `restored: ${wanted}`;
  }
  let file = wanted;
  try {
    $os.stat(`${app.dataDir()}/backups/${file}`);
  } catch (_) {
    file = require(`${__hooks}/lib/backup_copies.js`).fetch(app, String(name));
    if (!file) throw new Error(`There is no backup ${wanted} in ${app.dataDir()}/backups.`);
  }
  $os.writeFile(marker, wanted, 0o600);
  try {
    app.restoreBackup(new Context(), file);
  } catch (err) {
    $os.remove(marker);
    throw err;
  }
  return "";
}

module.exports = { create, list, created, beforeUpdate, restore };
