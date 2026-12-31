/// <reference path="../../pb_data/types.d.ts" />

// Running the server without an installer (ADR-0063 §2, §4): required
// configuration, built-in backups and the health check, the same for the
// native bundle and the Docker image.

const DEFAULT_BACKUP_CRON = "0 3 * * *";
const DEFAULT_BACKUP_KEEP = 14;
// Request logs (with IP addresses) are kept this many days; the privacy policy
// on the website names this value (#1118).
const DEFAULT_LOG_DAYS = 7;
const DEFAULT_HEALTH_URL = "http://127.0.0.1:8090";
// The most file storage one organization may use (ADR-0070), in megabytes.
const DEFAULT_ORG_STORAGE_LIMIT_MB = 1024;

/// Personal PDFs per person and organization (ADR-0083).
const DEFAULT_PERSONAL_STORAGE_LIMIT_MB = 50;
const MB = 1024 * 1024;

// PocketBase's global flags that take a separate value (`--dir x`).
const VALUE_FLAGS = ["--dir", "--hooksDir", "--hooksPool", "--migrationsDir", "--publicDir", "--encryptionEnv", "--queryTimeout"];

/// The command PocketBase runs: the first argument that is neither a flag
/// nor a flag's value ("serve", "superuser", "founder-invite", …).
function command(args) {
  const rest = (args || []).slice(1);
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (!a.startsWith("-")) return a;
    if (VALUE_FLAGS.indexOf(a) >= 0) i++;
  }
  return "";
}

/// True when the process runs the web server (`pocketbase serve`), not a
/// console command such as `superuser upsert` or `founder-invite`.
function serving() {
  return command($os.args) === "serve";
}

/// The backup schedule from SSC_BACKUP_CRON and SSC_BACKUP_KEEP:
/// `{cron, keep}`; `off` turns the automatic backups off (cron "").
function backupConfig() {
  const rawCron = ($os.getenv("SSC_BACKUP_CRON") || "").trim();
  const cron = rawCron === "" ? DEFAULT_BACKUP_CRON : rawCron === "off" ? "" : rawCron;
  const rawKeep = ($os.getenv("SSC_BACKUP_KEEP") || "").trim();
  let keep = DEFAULT_BACKUP_KEEP;
  if (rawKeep !== "") {
    if (!/^[1-9]\d*$/.test(rawKeep)) {
      throw new Error(`SSC_BACKUP_KEEP must be a whole number of at least 1, not "${rawKeep}".`);
    }
    keep = Number(rawKeep);
  }
  return { cron, keep };
}

/// The storage limit per organization from SSC_ORG_STORAGE_LIMIT_MB
/// (ADR-0070), in bytes: 1 GB by default; `null` (no limit) with `0` or
/// `off`. Throws on any other value that is not a whole number.
function orgStorageLimitBytes() {
  const raw = ($os.getenv("SSC_ORG_STORAGE_LIMIT_MB") || "").trim();
  if (raw === "") return DEFAULT_ORG_STORAGE_LIMIT_MB * MB;
  if (raw === "0" || raw.toLowerCase() === "off") return null;
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new Error(
      `SSC_ORG_STORAGE_LIMIT_MB must be a whole number of megabytes, or 0 or "off" for no limit, not "${raw}".`,
    );
  }
  return Number(raw) * MB;
}

/// The storage each person may use for their personal PDFs in one
/// organization (ADR-0083), in bytes, or `null` for no limit:
/// `SSC_PERSONAL_STORAGE_LIMIT_MB`, 50 MB when it is not set, `0` or
/// `off` for none.
function personalStorageLimitBytes() {
  const raw = ($os.getenv("SSC_PERSONAL_STORAGE_LIMIT_MB") || "").trim();
  if (raw === "") return DEFAULT_PERSONAL_STORAGE_LIMIT_MB * MB;
  if (raw === "0" || raw.toLowerCase() === "off") return null;
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new Error(
      `SSC_PERSONAL_STORAGE_LIMIT_MB must be a whole number of megabytes, or 0 or "off" for no limit, not "${raw}".`,
    );
  }
  return Number(raw) * MB;
}

/// The environment variable with the key that encrypts PocketBase's stored
/// settings (the SMTP password among them, issue #1621). The server is
/// started with `--encryptionEnv=SSC_SETTINGS_KEY`; without the variable
/// the settings stay as they are, in plain text.
const SETTINGS_KEY = "SSC_SETTINGS_KEY";

/// What is wrong with the settings key, or "": PocketBase takes a key of
/// exactly 32 characters and would otherwise fail later, when it saves the
/// settings, with a message that names neither the variable nor the length.
/// [encryptionEnv] is the name given with `--encryptionEnv`. A key without
/// that flag is a problem only for the server ([serving]): it would run
/// with settings in plain text although the operator set a key.
function settingsKeyProblem(encryptionEnv, serving) {
  const name = (encryptionEnv || "").trim();
  const ours = ($os.getenv(SETTINGS_KEY) || "").trim();
  if (name === "") {
    return ours === "" || !serving
      ? ""
      : `${SETTINGS_KEY} is set, but the server was started without ` +
        `--encryptionEnv=${SETTINGS_KEY}.`;
  }
  const key = $os.getenv(name) || "";
  if (key !== "" && key.length !== 32) {
    return `${name} must have exactly 32 characters (it has ${key.length}); ` +
      "create one with: openssl rand -hex 16";
  }
  return "";
}

/// Encrypts settings that are still stored in plain text (an installation
/// from before the key, issue #1621): PocketBase reads them either way but
/// encrypts only when it saves them. Returns whether it did.
function encryptStoredSettings(app) {
  const name = (app.encryptionEnv() || "").trim();
  if (name === "" || ($os.getenv(name) || "") === "") return false;
  const row = new DynamicModel({ value: "" });
  try {
    app.db().newQuery("SELECT value FROM _params WHERE id = 'settings'").one(row);
  } catch (_) {
    return false;
  }
  if (!String(row.value).trim().startsWith("{")) return false;
  app.save(app.settings());
  app.logger().info("Stored settings are encrypted now", "key", name);
  return true;
}

/// Throws when the settings key cannot be used (all commands: PocketBase
/// loads the settings for every one of them).
function checkSettingsKey(encryptionEnv, serving) {
  const problem = settingsKeyProblem(encryptionEnv, serving);
  if (problem) throw new Error(`Songvelope cannot start: ${problem}`);
}

/// Whether [text] is a schedule of five parts: minute, hour, day, month,
/// weekday, each "*", a number, a range, a list or with a step.
function isCron(text) {
  const limits = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 6]];
  const parts = text.split(" ");
  return parts.length === 5 && parts.every((part, i) =>
    part.split(",").every((piece) => {
      const m = /^(?:\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(piece);
      if (!m) return false;
      const [low, high] = limits[i];
      const from = m[1] === undefined ? low : Number(m[1]);
      const to = m[2] === undefined ? from : Number(m[2]);
      // PocketBase takes steps for "*" and ranges only.
      if (m[3] !== undefined && m[1] !== undefined && m[2] === undefined) return false;
      const step = m[3] === undefined ? 1 : Number(m[3]);
      return from >= low && to <= high && from <= to && step >= 1 && step <= high;
    }));
}

/// Refuses to serve with an invalid configuration, with a message that names
/// what is wrong, makes the key for stored invitation links when there is
/// none, and logs the effective storage limit.
function checkConfiguration() {
  require(`${__hooks}/lib/keys.js`).ensureInviteKey();
  const limit = orgStorageLimitBytes();
  const text = limit === null ? "off" : `${limit / MB} MB`;
  console.log(`Storage limit per organization: ${text}`);
  const personal = personalStorageLimitBytes();
  const personalText = personal === null ? "off" : `${personal / MB} MB`;
  console.log(`Personal PDFs per person and organization: ${personalText}`);
  require(`${__hooks}/lib/limits.js`).checkConfiguration();
  // Wrong settings for the second copy show at the start, not at night.
  const trial = ($os.getenv("SSC_BACKUP_TEST_CRON") || "").trim();
  if (trial !== "" && trial !== "off" && !isCron(trial)) {
    throw new Error(`SSC_BACKUP_TEST_CRON "${trial}" is not a valid cron expression.`);
  }
  const copies = require(`${__hooks}/lib/backup_copies.js`);
  require(`${__hooks}/lib/audit.js`).days();
  copies.encrypts();
  copies.keep();
  for (const target of copies.targets()) console.log(`Second copy of backups: ${target.name}`);
}

/// Applies the backup schedule to PocketBase's own automatic backups
/// (Settings → Backups). The environment wins over changes in the admin UI.
function applyBackupSettings(app) {
  const { cron, keep } = backupConfig();
  const settings = app.settings();
  if (settings.backups.cron === cron && settings.backups.cronMaxKeep === keep) return;
  settings.backups.cron = cron;
  settings.backups.cronMaxKeep = keep;
  try {
    app.save(settings);
  } catch (err) {
    throw new Error(`SSC_BACKUP_CRON "${cron}" is not a valid cron expression: ${err}`);
  }
  app.logger().info(
    "Automatic backups",
    "cron",
    cron === "" ? "off" : cron,
    "keep",
    keep,
  );
}

/// The server's public address from SSC_URL (e.g. https://chor.example.org):
/// invitation links and the links in mails are built from it. "" when the
/// variable is empty: then the address saved while setting up, or in the
/// admin UI, counts. Throws on anything that is no address.
function publicUrl() {
  const raw = ($os.getenv("SSC_URL") || "").trim().replace(/\/+$/, "");
  if (raw === "") return "";
  if (!/^https?:\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(raw)) {
    throw new Error(`SSC_URL must be an address like https://chor.example.org, not "${raw}".`);
  }
  return raw;
}

/// Takes the public address over into PocketBase's settings, and the app's
/// name for the mails.
function applyApplicationSettings(app) {
  const url = publicUrl();
  const settings = app.settings();
  let changed = false;
  if (url !== "" && settings.meta.appURL !== url) {
    settings.meta.appURL = url;
    changed = true;
  }
  // PocketBase's default, or the name this software had before 0.1.17. A name
  // the operator chose stays.
  if (["Acme", "SongSetCentral"].includes(settings.meta.appName)) {
    settings.meta.appName = "Songvelope";
    if (["Support", "SongSetCentral"].includes(settings.meta.senderName)) settings.meta.senderName = "Songvelope";
    changed = true;
  }
  if (changed) app.save(settings);
}

/// Saves the public address (setup page, command `address`).
function saveAddress(app, url) {
  const settings = app.settings();
  if (settings.meta.appURL === url) return;
  settings.meta.appURL = url;
  app.save(settings);
}

/// Takes the mail server over from SSC_SMTP_HOST, _PORT (587), _USER,
/// _PASSWORD and SSC_MAIL_FROM. Without SSC_SMTP_HOST the admin UI's settings stay.
/// Port 465 speaks TLS from the start, every other port uses STARTTLS.
function applyMailSettings(app) {
  const env = (name) => ($os.getenv(name) || "").trim();
  const host = env("SSC_SMTP_HOST");
  if (host === "") return;
  const rawPort = env("SSC_SMTP_PORT") || "587";
  if (!/^[1-9]\d{0,4}$/.test(rawPort)) {
    throw new Error(`SSC_SMTP_PORT must be a port number, not "${rawPort}".`);
  }
  const from = env("SSC_MAIL_FROM") || env("SSC_SMTP_USER");
  if (!require(`${__hooks}/lib/registration.js`).isMailAddress(from)) {
    throw new Error("SSC_MAIL_FROM must be the mail address the server sends from.");
  }
  const settings = app.settings();
  settings.smtp.enabled = true;
  settings.smtp.host = host;
  settings.smtp.port = Number(rawPort);
  settings.smtp.username = env("SSC_SMTP_USER");
  settings.smtp.password = $os.getenv("SSC_SMTP_PASSWORD") || "";
  settings.smtp.tls = rawPort === "465";
  settings.meta.senderAddress = from;
  app.save(settings);
}

/// The number of days PocketBase keeps its request logs, from SSC_LOG_DAYS
/// (default 7); 0 keeps no logs.
function logDays() {
  const raw = ($os.getenv("SSC_LOG_DAYS") || "").trim();
  if (raw === "") return DEFAULT_LOG_DAYS;
  if (!/^(0|[1-9]\d*)$/.test(raw)) {
    throw new Error(`SSC_LOG_DAYS must be a whole number of at least 0, not "${raw}".`);
  }
  return Number(raw);
}

/// Applies the log retention to PocketBase's logs (Settings → Logs). The
/// environment wins over changes in the admin UI.
function applyLogSettings(app) {
  const days = logDays();
  const settings = app.settings();
  if (settings.logs.maxDays === days) return;
  settings.logs.maxDays = days;
  app.save(settings);
  app.logger().info("Request logs", "days", days);
}

/// The request headers PocketBase takes the client's IP address from, from
/// SSC_TRUSTED_PROXY_HEADER (#1195): a header name or a comma-separated
/// list (e.g. "CF-Connecting-IP", "X-Forwarded-For"); "none" for a server
/// that is reached directly, without a proxy (no header trusted). `null`
/// when the variable is empty: the admin UI's setting stays as it is.
function trustedProxyHeaders() {
  const raw = ($os.getenv("SSC_TRUSTED_PROXY_HEADER") || "").trim();
  if (raw === "") return null;
  if (raw.toLowerCase() === "none") return [];
  const headers = raw.split(",").map((h) => h.trim()).filter((h) => h !== "");
  for (const h of headers) {
    // RFC 9110 field-name token characters.
    if (!/^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(h)) {
      throw new Error(
        `SSC_TRUSTED_PROXY_HEADER must name HTTP headers (e.g. CF-Connecting-IP) or be "none", not "${raw}".`,
      );
    }
  }
  return headers;
}

/// Applies the trusted proxy header to PocketBase (Settings → Trusted proxy),
/// which the per-IP rate limits depend on behind a reverse proxy or tunnel.
/// The environment wins over changes in the admin UI. Without the variable,
/// the admin UI's setting stays, and an empty one is reported at every start:
/// all clients would then share the proxy's rate-limit bucket.
function applyTrustedProxySettings(app) {
  const headers = trustedProxyHeaders();
  const settings = app.settings();
  const current = Array.from(settings.trustedProxy.headers || []);
  if (headers === null) {
    if (current.length === 0) {
      const message =
        "No trusted proxy header is configured: behind a reverse proxy or tunnel " +
        "every request seems to come from the proxy, and all clients share one " +
        "rate limit. Set SSC_TRUSTED_PROXY_HEADER (e.g. CF-Connecting-IP or " +
        'X-Forwarded-For), or "none" when the server is reached directly.';
      console.warn(`WARNING: ${message}`);
      app.logger().warn(message);
    }
    return;
  }
  if (current.length === headers.length && current.every((h, i) => h === headers[i])) return;
  settings.trustedProxy.headers = headers;
  app.save(settings);
  app.logger().info("Trusted proxy", "headers", headers.length === 0 ? "none" : headers.join(", "));
}

/// Checks that the server at [url] (default http://127.0.0.1:8090) answers
/// its health endpoint; throws otherwise, so the command exits with 1.
function healthcheck(url) {
  const base = String(url || $os.getenv("SSC_HEALTH_URL") || DEFAULT_HEALTH_URL).replace(/\/+$/, "");
  let status;
  try {
    status = $http.send({ url: `${base}/api/health`, method: "GET", timeout: 5 }).statusCode;
  } catch (err) {
    throw new Error(`unhealthy: ${base} does not answer (${err})`);
  }
  if (status !== 200) throw new Error(`unhealthy: ${base}/api/health answered ${status}`);
  return `healthy: ${base}`;
}

module.exports = {
  command,
  serving,
  isCron,
  backupConfig,
  orgStorageLimitBytes,
  personalStorageLimitBytes,
  checkConfiguration,
  settingsKeyProblem,
  checkSettingsKey,
  encryptStoredSettings,
  applyBackupSettings,
  publicUrl,
  applyApplicationSettings,
  saveAddress,
  applyMailSettings,
  logDays,
  applyLogSettings,
  trustedProxyHeaders,
  applyTrustedProxySettings,
  healthcheck,
};
