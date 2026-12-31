/// <reference path="../../pb_data/types.d.ts" />

// Setting up a new server in the browser (KONZEPT chapter 5): the first
// organization, the first account, the first group and its invitation link.
// Only an empty server can be set up, once, and only by somebody who reads the
// one-time code in the server's log: whoever finds the address first must not
// be able to take the server over.

const CODE_FILE = "setup-code.txt";
// No characters that are easily confused (0/O, 1/I/L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 12;
const KINDS = ["band", "choir", "orchestra", "club", "school", "other"];
const DONE = "sscSetupDone";

/// Whether the server is still empty. "Done" is final and remembered.
function pending(app) {
  if (app.store().get(DONE)) return false;
  if (app.countRecords("users") === 0 && app.countRecords("organizations") === 0) return true;
  app.store().set(DONE, true);
  return false;
}

/// The code as it is compared: without separators, in capitals.
function normalize(code) {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function code(app) {
  return normalize(require(`${__hooks}/lib/keys.js`).read(CODE_FILE) || app.store().get("sscSetupCode"));
}

/// At the start of an empty server: makes the code (the same after a restart)
/// and shows it in the log. Removes it once the server is set up.
function announce(app) {
  const keys = require(`${__hooks}/lib/keys.js`);
  if (!pending(app)) {
    keys.remove(CODE_FILE);
    return;
  }
  if (!code(app)) {
    const fresh = $security.randomStringWithAlphabet(CODE_LENGTH, ALPHABET).replace(/(.{4})(?=.)/g, "$1-");
    try {
      keys.write(CODE_FILE, fresh);
    } catch (_) {
      app.store().set("sscSetupCode", fresh);
    }
  }
  const shown = code(app).replace(/(.{4})(?=.)/g, "$1-");
  const url = require(`${__hooks}/lib/operations.js`).publicUrl();
  console.log(
    [
      "",
      "==============================================================",
      "  SongSetCentral is ready to be set up / kann eingerichtet werden",
      `  Open / Öffnen:  ${url || "http://<address of this computer>:8090"}/setup`,
      `  Code:           ${shown}`,
      "==============================================================",
      "",
    ].join("\n"),
  );
}

/// The address from the browser, or "" when it is none.
function cleanAddress(value) {
  const url = String(value || "").trim().replace(/\/+$/, "");
  return /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?$/.test(url) ? url : "";
}

function invalid(field, code, message) {
  return new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

/// POST /api/ssc/setup: everything or nothing, in one transaction.
function run(e) {
  if (!pending(e.app)) {
    throw new ApiError(410, "This server is already set up.", {
      code: new ValidationError("setup_done", "This server is already set up."),
    });
  }
  const body = e.requestInfo().body || {};
  const names = require(`${__hooks}/lib/names.js`);
  const text = (key) => (typeof body[key] === "string" ? names.clean(body[key]) : "");
  const expected = code(e.app);
  if (!expected || !$security.equal(normalize(body.code), expected)) {
    throw invalid("code", "invalid_code", "The code is wrong.");
  }
  for (const key of ["organization", "group", "first_name", "last_name", "email"]) {
    if (!text(key)) throw invalid(key, "validation_required", "Cannot be blank.");
  }
  if (KINDS.indexOf(text("kind")) < 0) throw invalid("kind", "invalid_kind", "Unknown kind of group.");
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 8) {
    throw invalid("password", "validation_min_text_constraint", "At least 8 characters.");
  }
  const ops = require(`${__hooks}/lib/operations.js`);
  const address = ops.publicUrl() || cleanAddress(body.address);
  if (!address) throw invalid("address", "invalid_address", "Not an address.");

  const own = require(`${__hooks}/lib/private.js`);
  // Left out by scripts for an older version: off.
  const mode = text("private_libraries") || "off";
  if (own.MODES.indexOf(mode) < 0) throw invalid("private_libraries", "invalid_mode", "Not off, on or organizations.");

  const guests = require(`${__hooks}/lib/guest_sets.js`);
  const guestMode = text("guest_sets") || "off";
  if (guests.MODES.indexOf(guestMode) < 0) throw invalid("guest_sets", "invalid_mode", "Not off, on or organizations.");

  // The page asks whether the notes for operators were read; scripts for an
  // older version leave it out.
  if (body.operator_notice !== undefined && body.operator_notice !== true) {
    throw invalid("operator_notice", "validation_required", "Read the notes for operators first.");
  }

  const invites = require(`${__hooks}/lib/invites.js`);
  let invite = null;
  let email = "";
  e.app.runInTransaction((txApp) => {
    // Two people at the same moment: only one of them gets the server.
    if (txApp.countRecords("users") > 0) {
      throw new ApiError(410, "This server is already set up.", {
        code: new ValidationError("setup_done", "This server is already set up."),
      });
    }
    const user = new Record(txApp.findCollectionByNameOrId("users"));
    user.setEmail(text("email"));
    user.setPassword(password);
    user.setVerified(true);
    user.set("first_name", text("first_name"));
    user.set("last_name", text("last_name"));
    names.apply(user);
    txApp.save(user);
    email = user.email();
    // The hooks make the creator the admin of both.
    const org = new Record(txApp.findCollectionByNameOrId("organizations"));
    org.set("name", text("organization"));
    org.set("updated_by", user.id);
    txApp.save(org);
    const band = new Record(txApp.findCollectionByNameOrId("bands"));
    band.set("organization", org.id);
    band.set("name", text("group"));
    band.set("kind", text("kind"));
    band.set("updated_by", user.id);
    txApp.save(band);
    own.choose(txApp, { mode });
    guests.choose(txApp, guestMode);
    if (body.operator_notice === true) {
      require(`${__hooks}/lib/state.js`).set(txApp, "operator_notice", { read: new Date().toISOString() });
    }
    invite = invites.issue(txApp, { organization: org.id, band: band.id, created_by: user.id });
  });
  ops.saveAddress(e.app, address);
  e.app.store().set(DONE, true);
  require(`${__hooks}/lib/keys.js`).remove(CODE_FILE);
  return e.json(200, {
    url: `${address}/invite/${invite.token}`,
    expires: invite.expires,
    address: address,
    email: email,
    web: require(`${__hooks}/lib/web.js`).index() !== null,
  });
}

const FILES = {
  "": ["index.html", "text/html; charset=utf-8"],
  "setup.css": ["setup.css", "text/css; charset=utf-8"],
  "setup.js": ["setup.js", "text/javascript; charset=utf-8"],
  "qrcode.js": ["qrcode.js", "text/javascript; charset=utf-8"],
};

/// The page and its files; once the server is set up, the page leads to the app.
function file(e, name) {
  const entry = FILES[name];
  if (!entry) throw new NotFoundError();
  if (name === "" && !pending(e.app)) return e.redirect(302, "/");
  const h = e.response.header();
  require(`${__hooks}/lib/web.js`).securityHeaders(
    h,
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'self'; " +
      "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  );
  h.set("Cache-Control", "no-store");
  return e.blob(200, entry[1], $os.readFile(`${__hooks}/setup/${entry[0]}`));
}

module.exports = { KINDS, pending, announce, cleanAddress, run, file };
