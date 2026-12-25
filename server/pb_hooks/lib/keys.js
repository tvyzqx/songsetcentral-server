/// <reference path="../../pb_data/types.d.ts" />

// Files the server keeps for itself outside the data directory, so they never
// end up in a backup: the key for stored invitation links, created at the first start
// (nobody has to invent one), and the one-time setup code.
//
// SSC_KEY_DIR names the directory; the default is `keys` next to the hooks.

const INVITE_KEY_FILE = "invite.key";

function dir() {
  return (($os.getenv("SSC_KEY_DIR") || "").trim() || `${__hooks}/../keys`).replace(/\/+$/, "");
}

/// The trimmed text of a file in [dir], or "".
function read(name) {
  try {
    return toString($os.readFile(`${dir()}/${name}`)).trim();
  } catch (_) {
    return "";
  }
}

/// Writes a file only the server's user can read. Throws when it cannot.
function write(name, text) {
  $os.mkdirAll(dir(), 0o700);
  $os.writeFile(`${dir()}/${name}`, `${text}\n`, 0o600);
}

function remove(name) {
  try {
    $os.remove(`${dir()}/${name}`);
  } catch (_) {
    // Not there.
  }
}

/// SSC_INVITE_KEY, or the key created at the first start.
function inviteKey() {
  return ($os.getenv("SSC_INVITE_KEY") || "").trim() || read(INVITE_KEY_FILE);
}

/// Creates the key when there is none. Throws with a message for the operator
/// when the directory cannot be written.
function ensureInviteKey() {
  if (inviteKey()) return;
  try {
    write(INVITE_KEY_FILE, $security.randomString(43));
  } catch (err) {
    throw new Error(
      `SongSetCentral cannot start: it cannot save its key in ${dir()} (${err}). ` +
        "Make the directory writable for the server, name another one with SSC_KEY_DIR, or set SSC_INVITE_KEY.",
    );
  }
}

module.exports = { dir, read, write, remove, inviteKey, ensureInviteKey };
