/// <reference path="../../pb_data/types.d.ts" />

// Stores equal files once: the second becomes another name for the first
// (hard link). For everybody nothing changes: every record keeps its file,
// deleting one leaves the other. Files are never changed in place, neither
// here nor by PocketBase, so two names are safe.
//
// Candidates have the same size and noted MD5; linked is only what is equal
// byte by byte, because a checksum can be forged.

const MIN_BYTES = 4096;

/// Which file on the disk it is, so linked ones are not read again; "" when
/// the system does not tell.
function identity(info) {
  try {
    const sys = info.sys();
    return sys && sys.ino ? `${sys.dev}:${sys.ino}` : "";
  } catch (_) {
    return "";
  }
}

function run(app) {
  const result = { checked: 0, linked: 0, bytes: 0 };
  if (app.settings().s3.enabled) return result;
  const check = require(`${__hooks}/lib/check.js`);
  const first = {};
  for (const f of check.namedFiles(app)) {
    const info = check.fileInfo(f.path);
    if (!info || Number(info.size()) < MIN_BYTES) continue;
    const md5 = check.notedMd5(f.path);
    if (!md5) continue;
    result.checked++;
    const key = `${info.size()}:${md5}`;
    const same = (first[key] = first[key] || []);
    const id = identity(info);
    if (id && same.some((s) => s.id === id)) continue;
    const bytes = same.length > 0 ? toString($os.readFile(f.path)) : null;
    // Not damaged copies: the noted checksum must be true for both.
    if (bytes !== null && $security.md5(bytes) !== md5) continue;
    const twin = same.filter((s) => toString($os.readFile(s.path)) === bytes)[0];
    if (!twin) {
      same.push({ path: f.path, id });
      continue;
    }
    try {
      link(app, twin.path, f.path);
    } catch (err) {
      // A disk without links (some network shares): it stays as it was.
      app.logger().warn("Equal files cannot share their place on this disk", "error", String(err));
      return result;
    }
    result.linked++;
    result.bytes += Number(info.size());
  }
  return result;
}

/// [path] becomes another name for [target], in one step.
function link(app, target, path) {
  const base = `${app.dataDir()}/storage`;
  const root = $os.openRoot(base);
  const at = (p) => p.substring(base.length + 1);
  try {
    const temp = `${at(path)}.link`;
    try {
      root.remove(temp); // Left over from an interruption.
    } catch (_) {
      // The usual case.
    }
    root.link(at(target), temp);
    root.rename(temp, at(path));
  } finally {
    root.close();
  }
}

module.exports = { run };
