/// <reference path="../../pb_data/types.d.ts" />

// How much room there is. PocketBase cannot tell how much of a disk is free,
// so the system's own tools are asked; the Docker image has none, there a
// small file is written instead.

const PROBE_MB = 64;

/// Free bytes where [dir] is, or null when nobody can say.
function free(dir) {
  try {
    // POSIX: second line, fourth column, in 1024-byte blocks.
    const line = toString($os.cmd("df", "-Pk", dir).output()).trim().split("\n").pop();
    const n = Number(line.trim().split(/\s+/)[3]);
    if (Number.isFinite(n)) return n * 1024;
  } catch (_) {
    // No df here.
  }
  try {
    const drive = /^([A-Za-z]):/.exec(dir);
    if (!drive) return null;
    const text = toString($os.cmd("powershell", "-NoProfile", "-Command", `(Get-PSDrive ${drive[1]}).Free`).output());
    const n = Number(text.trim());
    return text.trim() !== "" && Number.isFinite(n) ? n : null;
  } catch (_) {
    return null;
  }
}

/// Whether [PROBE_MB] really fit into [dir]. Throws with the system's reason.
function probe(dir) {
  const name = ".ssc-room";
  const root = $os.openRoot(dir);
  try {
    const f = root.create(name);
    try {
      // Not zeros: some file systems would store nothing for them.
      const block = $security.pseudorandomString(1024 * 1024);
      for (let i = 0; i < PROBE_MB; i++) f.writeString(block);
      f.sync();
    } finally {
      f.close();
      root.remove(name);
    }
  } finally {
    root.close();
  }
}

function sizeOf(path) {
  try {
    return Number($os.stat(path).size());
  } catch (_) {
    return 0;
  }
}

/// {database, files, backups, free}, in bytes; `files` as the records say.
function usage(app) {
  const dir = app.dataDir();
  const sum = (table, field) => {
    try {
      const row = new DynamicModel({ n: 0 });
      app.db().newQuery(`SELECT COALESCE(SUM(${field}), 0) AS n FROM ${table} WHERE purged = FALSE`).one(row);
      return Number(row.n);
    } catch (_) {
      return 0;
    }
  };
  let backups = 0;
  for (const b of require(`${__hooks}/lib/backups.js`).list(app)) backups += b.size;
  return {
    database: ["data.db", "data.db-wal", "auxiliary.db", "auxiliary.db-wal"].reduce((n, f) => n + sizeOf(`${dir}/${f}`), 0),
    files:
      sum("attachments", "size_bytes") + sum("personal_attachments", "size_bytes") +
      sum("version_files", "size_bytes") + sum("song_media", "size_bytes") + sum("song_reports", "screenshot_bytes"),
    backups,
    free: free(dir),
  };
}

module.exports = { PROBE_MB, free, probe, usage };
