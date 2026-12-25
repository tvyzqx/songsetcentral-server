/// <reference path="../../pb_data/types.d.ts" />

// MusicXML files (SongSetCentral). PocketBase only sees "some XML" or "some
// ZIP"; this module looks into the file. PocketBase runs every hook handler
// in its own context, so handlers load this module with require().

const MAX_BYTES = 10 * 1024 * 1024;
/// The most a compressed score may unpack to: protects the devices.
const MAX_UNPACKED = 100 * 1024 * 1024;
const ROOTS = ["score-partwise", "score-timewise"];

/// "xml", "zip", "" (a PDF or raster image, which PocketBase checks itself)
/// or "text" (anything else: plain text is only allowed because PocketBase
/// takes MusicXML in UTF-16 for it) by the first bytes of the file.
function container(bytes) {
  const b = (i) => (i < bytes.length ? Number(bytes[i]) : -1);
  if (b(0) === 0x50 && b(1) === 0x4b) return "zip";
  let i = 0;
  if (b(0) === 0xef && b(1) === 0xbb && b(2) === 0xbf) i = 3;
  if ((b(0) === 0xff && b(1) === 0xfe) || (b(0) === 0xfe && b(1) === 0xff)) return "xml";
  while (b(i) === 0x20 || b(i) === 0x09 || b(i) === 0x0a || b(i) === 0x0d) i++;
  if (b(i) === 0x3c) return "xml";
  const binary = [
    [0x25, 0x50, 0x44, 0x46], // PDF
    [0x89, 0x50, 0x4e, 0x47], // PNG
    [0xff, 0xd8, 0xff], // JPEG
    [0x47, 0x49, 0x46, 0x38], // GIF
    [0x52, 0x49, 0x46, 0x46], // WebP
  ];
  return binary.some((magic) => magic.every((x, n) => b(n) === x)) ? "" : "text";
}

/// The start of the file as text; UTF-16 with a byte order mark as well.
/// Only ASCII matters here: the names of elements before and at the root.
function head(bytes) {
  const max = Math.min(bytes.length, 64 * 1024);
  const first = Number(bytes[0]);
  const second = bytes.length > 1 ? Number(bytes[1]) : -1;
  const wide = (first === 0xff && second === 0xfe) || (first === 0xfe && second === 0xff);
  const parts = [];
  if (wide) {
    const low = first === 0xff ? 0 : 1;
    for (let i = 2; i + 1 < max; i += 2) {
      parts.push(String.fromCharCode(Number(bytes[i + low]) | (Number(bytes[i + 1 - low]) << 8)));
    }
  } else {
    const start = first === 0xef ? 3 : 0;
    for (let i = start; i < max; i++) parts.push(String.fromCharCode(Number(bytes[i])));
  }
  return parts.join("");
}

/// The name of the root element: skips declaration, comments and doctype.
function rootElement(text) {
  let i = 0;
  while (i < text.length) {
    const rest = text.substring(i);
    const space = /^\s+/.exec(rest);
    if (space) {
      i += space[0].length;
      continue;
    }
    if (rest.startsWith("<?")) {
      const end = text.indexOf("?>", i);
      if (end < 0) return "";
      i = end + 2;
    } else if (rest.startsWith("<!--")) {
      const end = text.indexOf("-->", i);
      if (end < 0) return "";
      i = end + 3;
    } else if (rest.startsWith("<!")) {
      let depth = 0;
      let end = -1;
      for (let j = i; j < text.length; j++) {
        const c = text[j];
        if (c === "[") depth++;
        else if (c === "]") depth--;
        else if (c === ">" && depth === 0) {
          end = j;
          break;
        }
      }
      if (end < 0) return "";
      i = end + 1;
    } else {
      const m = /^<([A-Za-z_][A-Za-z0-9_.:-]*)/.exec(rest);
      return m ? m[1] : "";
    }
  }
  return "";
}

/// The entries of a ZIP file from its central directory: `[{name, size}]`,
/// or null when it cannot be read.
function zipEntries(bytes) {
  const u8 = (i) => Number(bytes[i]);
  const u16 = (i) => u8(i) + u8(i + 1) * 0x100;
  const u32 = (i) => u16(i) + u16(i + 2) * 0x10000;
  let end = -1;
  for (let i = bytes.length - 22; i >= 0 && i >= bytes.length - 22 - 0xffff; i--) {
    if (u8(i) === 0x50 && u8(i + 1) === 0x4b && u8(i + 2) === 5 && u8(i + 3) === 6) {
      end = i;
      break;
    }
  }
  if (end < 0) return null;
  const count = u16(end + 10);
  let at = u32(end + 16);
  const entries = [];
  for (let n = 0; n < count; n++) {
    if (at + 46 > bytes.length || u32(at) !== 0x02014b50) return null;
    const nameLength = u16(at + 28);
    if (at + 46 + nameLength > bytes.length) return null;
    let name = "";
    for (let i = 0; i < nameLength; i++) name += String.fromCharCode(u8(at + 46 + i));
    entries.push({ name: name, size: u32(at + 24) });
    at += 46 + nameLength + u16(at + 30) + u16(at + 32);
  }
  return entries;
}

/// Why the file is no score ("" when it is one).
function problem(bytes, type) {
  if (type === "text" || type === "") return "This file type is not supported.";
  if (type === "xml") {
    return ROOTS.includes(rootElement(head(bytes))) ? "" : "The XML file is not a MusicXML score.";
  }
  const entries = zipEntries(bytes);
  if (entries === null) return "The compressed file cannot be read.";
  if (!entries.some((x) => x.name === "META-INF/container.xml")) {
    return "The compressed file is not a MusicXML score (.mxl).";
  }
  if (!entries.some((x) => !x.name.startsWith("META-INF/") && /\.(xml|musicxml)$/i.test(x.name))) {
    return "The compressed file contains no score.";
  }
  if (entries.reduce((sum, x) => sum + x.size, 0) > MAX_UNPACKED) {
    return "The compressed file unpacks to too much data.";
  }
  return "";
}

function readBytes(file) {
  const reader = file.reader.open();
  try {
    return toBytes(reader, MAX_BYTES);
  } finally {
    reader.close();
  }
}

/// Checks the files uploaded for [field] of a create request and sets
/// `kind`: "score" for MusicXML, "other" for everything else. SVGs keep
/// PocketBase's own check, which is stricter than "some XML": an SVG it does
/// not recognise is refused here. With [scoresOnly] nothing but MusicXML
/// passes.
function checkUpload(e, field, scoresOnly) {
  let files = [];
  try {
    files = e.findUploadedFiles(field) || [];
  } catch (_) {
    files = [];
  }
  let score = false;
  for (const file of files) {
    if (Number(file.size) > MAX_BYTES) continue; // PocketBase refuses it.
    const bytes = readBytes(file);
    const type = container(bytes);
    if (type === "" && !scoresOnly) continue;
    const reason = problem(bytes, type);
    if (reason === "") {
      score = true;
      continue;
    }
    // SVGs PocketBase recognises pass its own check; it takes the others for
    // text/xml, which is only allowed for scores.
    if (type === "xml" && !scoresOnly && isSvg(bytes)) continue;
    throw new BadRequestError("The file is not supported.", {
      [field]: new ValidationError("validation_invalid_mime_type", reason),
    });
  }
  if (e.record.collection().fields.getByName("kind")) {
    e.record.set("kind", score ? "score" : "other");
  }
}

const WS = "[ \\t\\n\\r\\f]";

/// Whether the file is an SVG the server accepted before the MusicXML types
/// were allowed: with an XML declaration that has a `version`, or without
/// one and with the SVG namespace. A byte order mark, upper-case tags, text
/// after a leading comment and an SVG without namespace stay refused.
function isSvg(bytes) {
  const parts = [];
  for (let i = 0; i < Math.min(bytes.length, 4096); i++) {
    const c = Number(bytes[i]);
    if (c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0c && c !== 0x0d) return false;
    if (i === 0 && c === 0xef) return false;
    parts.push(String.fromCharCode(c));
  }
  const text = parts.join("").replace(new RegExp(`^${WS}*`), "");
  const declaration = new RegExp(`^<\\?xml${WS}([^?]*)\\?>`).exec(text);
  if (declaration) {
    return /(^|\s)version\s*=/.test(declaration[1]) && rootElement(text) === "svg";
  }
  const rest = text.replace(/^(<!--[\s\S]*?-->)*/, "");
  const start = new RegExp(`^<svg${WS}((?:[^>"']|"[^"]*"|'[^']*')*)>`).exec(rest);
  return !!start && /(^|\s)xmlns\s*=\s*(["'])http:\/\/www\.w3\.org\/2000\/svg\2/.test(start[1]);
}

module.exports = { container, head, rootElement, zipEntries, problem, isSvg, checkUpload };
