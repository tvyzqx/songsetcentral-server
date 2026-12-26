/// <reference path="../../pb_data/types.d.ts" />

// Encrypted copies of backups (lib/backup_copies.js): AES-256-GCM in pieces,
// so a file of any size needs little memory. docs/anleitung/notfall.*.md
// describes the format.
//
//   SSCBACKUP1 <salt> <piece size>\n
//   <base64 of nonce + encrypted piece + tag>\n     one line per piece
//
// Every piece has its own key, made from the backup key, the salt, its
// number and whether it is the last one: pieces cannot be swapped, left out
// or cut off without the decryption failing.

const MAGIC = "SSCBACKUP1";
const PIECE = 4 * 1024 * 1024;

/// 32 characters below 0x80 from a digest: `$security.encrypt` takes the
/// key as text, see tokenKey in lib/invites.js.
function asKey(digest) {
  let key = "";
  for (let i = 0; i < 64; i += 2) {
    key += String.fromCharCode(parseInt(digest.substr(i, 2), 16) & 0x7f);
  }
  return key;
}

function pieceKey(secret, salt, index, last) {
  return asKey($security.hs256(`${MAGIC}:${salt}:${index}:${last ? "last" : "more"}`, secret));
}

/// Length of the base64 line of a piece with [n] bytes (12 nonce, 16 tag).
function lineLength(n) {
  return 4 * Math.ceil((n + 28) / 3);
}

function inDirectory(path, body) {
  const root = $os.openRoot($filepath.dir(path));
  try {
    return body(root, $filepath.base(path));
  } finally {
    root.close();
  }
}

/// Encrypts the file [from] into the new file [to] with [secret].
function encryptFile(from, to, secret) {
  const size = Number($os.stat(from).size());
  const salt = $security.randomString(32);
  inDirectory(from, (source, sourceName) =>
    inDirectory(to, (target, targetName) => {
      const input = source.open(sourceName);
      const output = target.create(targetName);
      try {
        output.writeString(`${MAGIC} ${salt} ${PIECE}\n`);
        const pieces = Math.max(1, Math.ceil(size / PIECE));
        for (let i = 0; i < pieces; i++) {
          const bytes = toBytes(input, PIECE);
          const expected = i < pieces - 1 ? PIECE : size - PIECE * (pieces - 1);
          if (bytes.length !== expected) throw new Error(`${from} changed while it was read.`);
          output.writeString($security.encrypt(bytes, pieceKey(secret, salt, i, i === pieces - 1)));
          output.writeString("\n");
        }
        output.sync();
      } finally {
        input.close();
        output.close();
      }
    }));
}

/// Decrypts [from] into the new file [to]. Throws "wrong key or damaged"
/// before anything wrong is taken for the data.
function decryptFile(from, to, secret) {
  const size = Number($os.stat(from).size());
  inDirectory(from, (source, sourceName) =>
    inDirectory(to, (target, targetName) => {
      const input = source.open(sourceName);
      const output = target.create(targetName);
      try {
        let header = "";
        while (header.length < 100) {
          const c = readerToString(input, 1);
          if (c === "" || c === "\n") break;
          header += c;
        }
        const m = /^SSCBACKUP1 ([A-Za-z0-9]{32}) (\d{1,9})$/.exec(header);
        if (!m) throw new Error(`${from} is not an encrypted backup of SongSetCentral.`);
        const piece = Number(m[2]);
        let at = header.length + 1;
        for (let i = 0; at < size; i++) {
          const length = Math.min(lineLength(piece) + 1, size - at);
          const line = readerToString(input, length);
          at += length;
          let text;
          try {
            text = $security.decrypt(line.trim(), pieceKey(secret, m[1], i, at >= size));
          } catch (_) {
            throw new Error("The backup key is wrong, or the file is damaged or incomplete.");
          }
          output.write(toBytes(text));
        }
        output.sync();
      } finally {
        input.close();
        output.close();
      }
    }));
}

function isEncrypted(path) {
  return inDirectory(path, (root, name) => {
    const f = root.open(name);
    try {
      return readerToString(f, MAGIC.length) === MAGIC;
    } finally {
      f.close();
    }
  });
}

module.exports = { MAGIC, encryptFile, decryptFile, isEncrypted };
