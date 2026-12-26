/// <reference path="../../pb_data/types.d.ts" />

// Web client (ADR-0018): a Flutter web build served by PocketBase from its
// public directory. Settings (docs/operations/server.md, "Web client"):
// - SSC_WEB_URL: public URL of the web client, e.g.
//   https://app.songsetcentral.example (a tunnel hostname pointing to this server);
// - SSC_PUBLIC_DIR: the public directory (--publicDir) with the build;
//   default pb_public next to the hooks, as in the server bundle (ADR-0063).

/// Public URL of the web client without a trailing slash, or "".
function webUrl() {
  return ($os.getenv("SSC_WEB_URL") || "").trim().replace(/\/+$/, "");
}

function publicDir() {
  return ($os.getenv("SSC_PUBLIC_DIR") || "").trim() || `${__hooks}/../pb_public`;
}

/// The web client's index.html, or null if no web build is installed.
function index() {
  try {
    return toString($os.readFile(publicDir() + "/index.html"));
  } catch (_) {
    return null;
  }
}

/// Whether the web client can be offered: configured and installed.
function available() {
  return webUrl() !== "" && index() !== null;
}

/// Content Security Policy of the web client (#1196). What the Flutter web
/// build needs, all from this server (tool/build-web.sh, no CDN):
/// - scripts only from this origin (index.html has no inline script) and
///   'wasm-unsafe-eval' for WebAssembly: CanvasKit, sqlite3 (drift), pdfium
///   (pdfrx), SoLoud and zxing;
/// - workers from this origin (drift, SoLoud, zxing, the service worker) and
///   blob: (pdfrx starts its pdfium worker from a blob URL);
/// - inline styles: the Flutter engine and index.html's splash set them;
/// - images, fonts and media from this origin, data: and blob: (decoded
///   attachments, PDF pages);
/// - connections to this origin (the API and its realtime SSE: the web
///   client calls the API on the hostname it was loaded from, ADR-0018),
///   blob: and data:. Flutter's fallback fonts come from here too;
/// - never framed (frame-ancestors 'none'), no plugins, base and form
///   targets only this origin.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  "connect-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/// Security headers of every page and file outside the API (#1196); the
/// invitation landing page sets its own, stricter policy.
function securityHeaders(h, csp) {
  h.set("Content-Security-Policy", csp);
  h.set("X-Content-Type-Options", "nosniff");
  // Invitation tokens are in URL paths (/invite/<token>).
  h.set("Referrer-Policy", "no-referrer");
}

/// Headers for the web client's files (everything but the API and the admin
/// UI):
/// - the security headers above (#1196);
/// - cross-origin isolation, so browsers give its database OPFS instead of
///   the IndexedDB fallback (ADR-0018); "credentialless" keeps cross-origin
///   resources without CORP headers working, browsers without it fall back
///   to IndexedDB;
/// - "private, no-cache": Flutter web files keep their names between builds, so
///   browsers and Cloudflare must revalidate them (304 when unchanged)
///   instead of keeping an old build for hours after a deploy (#121).
///   "private" because Cloudflare otherwise replaces it with its own four
///   hours for scripts, and an old app would meet new workers;
/// - the large files come compressed to browsers that take it: the release
///   has a .gz beside them, so it costs no time here.
function webHeaders(e) {
  const path = e.request.url.path || "";
  if (!path.startsWith("/api/") && !path.startsWith("/_/")) {
    const h = e.response.header();
    securityHeaders(h, CSP);
    h.set("Cross-Origin-Opener-Policy", "same-origin");
    h.set("Cross-Origin-Embedder-Policy", "credentialless");
    h.set("Cache-Control", "private, no-cache");
    const packed = compressed(e, path);
    if (packed) {
      h.set("Content-Type", packed.type);
      h.set("Content-Encoding", "gzip");
      h.set("Vary", "Accept-Encoding");
      return e.fileFS($os.dirFS(publicDir()), packed.name);
    }
  }
  return e.next();
}

const PACKED_TYPES = {
  js: "text/javascript; charset=utf-8",
  wasm: "application/wasm",
  ttf: "font/ttf",
};

/// The .gz beside a file of the web client, or null.
function compressed(e, path) {
  const method = e.request.method;
  if (method !== "GET" && method !== "HEAD") return null;
  const ending = /^\/[A-Za-z0-9_\/.-]+\.(js|wasm|ttf)$/.exec(path);
  if (!ending || path.includes("..")) return null;
  const accepted = e.request.header.get("Accept-Encoding") || "";
  if (!/\bgzip\b(?!\s*;\s*q=0(\.0*)?\s*(,|$))/.test(accepted)) return null;
  // Only the whole file: a part of the .gz would be a part of something else.
  if (e.request.header.get("Range")) return null;
  const name = path.slice(1) + ".gz";
  try {
    if ($os.stat(publicDir() + "/" + name).isDir()) return null;
  } catch (_) {
    return null;
  }
  return { name: name, type: PACKED_TYPES[ending[1]] };
}

module.exports = { webUrl, index, available, securityHeaders, webHeaders };
