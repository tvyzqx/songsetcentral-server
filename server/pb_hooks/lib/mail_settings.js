/// <reference path="../../pb_data/types.d.ts" />

// The mailbox the server sends from, entered at /operator → Operation. What
// SSC_SMTP_HOST says in the environment wins; the page only shows it then.
//
// The password goes in and never comes out: not in an answer, not in a log.

function invalid(field, code, message) {
  return new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

function fixed() {
  return ($os.getenv("SSC_SMTP_HOST") || "").trim() !== "";
}

/// Whether PocketBase stores its settings encrypted (SSC_SETTINGS_KEY).
function encrypted(app) {
  const name = (app.encryptionEnv() || "").trim();
  return name !== "" && ($os.getenv(name) || "") !== "";
}

/// For the operator's page.
function show(app) {
  const { smtp, meta } = app.settings();
  const reg = require(`${__hooks}/lib/registration.js`);
  return {
    enabled: smtp.enabled,
    fixed: fixed(),
    host: smtp.enabled ? smtp.host : "",
    port: smtp.enabled ? smtp.port : 587,
    username: smtp.enabled ? smtp.username : "",
    hasPassword: smtp.enabled && smtp.password !== "",
    from: smtp.enabled ? meta.senderAddress : "",
    encrypted: encrypted(app),
    // Whether new accounts have to open the link in a mail.
    confirm: { mode: reg.verificationMode(app), fixed: reg.verificationSetting() !== "", active: reg.emailVerification(app) === "required" },
  };
}

/// The wanted mailbox out of a request, complete and checked.
function read(app, body) {
  const now = app.settings().smtp;
  const text = (name) => String(body[name] === undefined || body[name] === null ? "" : body[name]).trim();
  const host = text("host").toLowerCase();
  if (!/^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?$/.test(host)) throw invalid("host", "invalid_host", "Not the name of a mail server.");
  const port = Number(text("port") || "587");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw invalid("port", "invalid_port", "Not a port number.");
  const username = text("username");
  // Nothing that could end a line of the conversation with the mail server.
  if (username.length > 255 || /[\x00-\x1f\x7f]/.test(username)) throw invalid("username", "invalid_username", "Not a user name.");
  const from = text("from") || username;
  if (!require(`${__hooks}/lib/registration.js`).isMailAddress(from)) {
    throw invalid("from", "invalid_from", "The mail address the server sends from is missing.");
  }
  let password = body.password === undefined || body.password === null ? "" : String(body.password);
  if (password.length > 500 || /[\x00-\x1f\x7f]/.test(password)) throw invalid("password", "invalid_password", "Not a password.");
  if (!username) password = "";
  else if (!password) {
    // The stored password goes only where it already goes, or the page could
    // send it to any other computer.
    const same = now.enabled && now.host === host && now.port === port && now.username === username;
    if (!same || !now.password) throw invalid("password", "password_needed", "Enter the password of the mailbox.");
    password = now.password;
  }
  return { enabled: true, host, port, username, password, tls: port === 465, from };
}

function put(settings, box) {
  for (const key of ["enabled", "host", "port", "username", "password", "tls"]) settings.smtp[key] = box[key];
  settings.meta.senderAddress = box.from;
}

/// Saves the mailbox, but only when a mail to the operator went out through
/// it: with a mailbox that does not work, nobody could confirm an account.
/// Returns what went wrong, or "".
function save(app, body, operator, lang) {
  if (fixed()) throw invalid("host", "set_by_environment", "SSC_SMTP_HOST is set in the configuration.");
  const lib = (name) => require(`${__hooks}/lib/${name}.js`);
  const settings = app.settings();
  if (body.enabled === false) {
    put(settings, { enabled: false, host: "", port: 587, username: "", password: "", tls: false, from: settings.meta.senderAddress });
    app.save(settings);
    lib("registration").track(app);
    return "";
  }
  const box = read(app, body);
  const { smtp, meta } = settings;
  const before = {
    enabled: smtp.enabled, host: smtp.host, port: smtp.port, username: smtp.username, password: smtp.password, tls: smtp.tls,
    from: meta.senderAddress,
  };
  const mails = lib("mails");
  const last = lib("state").get(app, mails.STATE);
  // Only in memory until the mail is out.
  put(settings, box);
  try {
    mails.test(app, operator, lang);
  } catch (err) {
    put(settings, before);
    lib("state").note(app, mails.STATE, last || {});
    // The operator's own mail server: its words help, but nothing secret in them.
    let text = String(err).replace(/^(GoError|Error): /, "").replace(/[^\s<>"']+@[^\s<>"',;:]+/g, "…");
    if (box.password) text = text.split(box.password).join("…");
    return text.substring(0, 300);
  }
  app.save(settings);
  lib("registration").track(app);
  return "";
}

module.exports = { show, save };
