// Registration mode and email verification set by the server operator in
// the environment (/etc/songsetcentral/songsetcentral.env or the container's, ADR-0024).

/// "invite_only" (default) or "open" (SSC_REGISTRATION).
function mode() {
  const value = ($os.getenv("SSC_REGISTRATION") || "").trim().toLowerCase();
  return value === "open" ? "open" : "invite_only";
}

function inviteOnly() {
  return mode() === "invite_only";
}

const VERIFICATION = "email_verification";

/// What SSC_EMAIL_VERIFICATION says: "required", "off", or "" when the
/// operator's page decides.
function verificationSetting() {
  const value = ($os.getenv("SSC_EMAIL_VERIFICATION") || "").trim().toLowerCase();
  return value === "required" || value === "off" ? value : "";
}

function verificationState(app) {
  return require(`${__hooks}/lib/state.js`).get(app, VERIFICATION) || {};
}

/// "auto" (the default): new accounts confirm their address as soon as the
/// server can send mail. "off": never. "required" from the environment: every
/// account, also those from before.
function verificationMode(app) {
  return verificationSetting() || (verificationState(app).off ? "off" : "auto");
}

/// "required" only if the server can send mail (SMTP), so a configuration
/// mistake locks nobody out; otherwise "off".
function emailVerification(app) {
  return app.settings().smtp.enabled && verificationMode(app) !== "off" ? "required" : "off";
}

/// Remembers since when addresses have to be confirmed. Accounts made before
/// go on without it. Called whenever the mail server or the switch changes.
function track(app) {
  const state = verificationState(app);
  const on = emailVerification(app) === "required";
  if (on === !!state.since) return;
  if (on) state.since = new Date().toISOString().replace("T", " ");
  else delete state.since;
  require(`${__hooks}/lib/state.js`).set(app, VERIFICATION, state);
}

/// The operator's switch: "auto" or "off".
function chooseVerification(app, mode) {
  if (verificationSetting()) {
    throw new BadRequestError("SSC_EMAIL_VERIFICATION is set in the configuration.", {
      mode: new ValidationError("set_by_environment", "SSC_EMAIL_VERIFICATION is set in the configuration."),
    });
  }
  if (mode !== "auto" && mode !== "off") {
    throw new BadRequestError("Not auto or off.", { mode: new ValidationError("invalid_mode", "Not auto or off.") });
  }
  const state = verificationState(app);
  if (mode === "off") state.off = true;
  else delete state.off;
  require(`${__hooks}/lib/state.js`).set(app, VERIFICATION, state);
  track(app);
}

/// Whether [user] has to confirm the address before signing in.
function mustConfirm(app, user) {
  if (user.verified() || emailVerification(app) !== "required") return false;
  if (verificationSetting() === "required") return true;
  const since = verificationState(app).since;
  return !!since && user.getString("created") >= since;
}

/// Sends the mail with the link. Signing up and the sign-in right after it
/// send one mail, not two.
function sendConfirmation(app, user) {
  const key = `sscConfirm:${user.id}`;
  if (Number(app.store().get(key) || 0) > Date.now() - 60 * 1000) return;
  app.store().set(key, Date.now());
  try {
    $mails.sendRecordVerification(app, user);
  } catch (err) {
    app.logger().error("Sending the verification mail failed", "error", String(err));
  }
}

/// What the operator set as SSC_OPERATOR_CONTACT, trimmed.
function operatorContactSetting() {
  return ($os.getenv("SSC_OPERATOR_CONTACT") || "").trim();
}

/// Whether [value] is a plain mail address (no display name, no spaces, no
/// characters that would let it carry a subject or further recipients into
/// the `mailto:` link the app builds from it).
function isMailAddress(value) {
  return value.length <= 254 && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(value);
}

/// The mail address people ask for a new organization (ADR-0079), or ""
/// when none is set, it is not a mail address or the server is open, where
/// everybody founds organizations themselves. Public: anybody who reaches
/// the server reads it in the config route.
function operatorContact() {
  const value = operatorContactSetting();
  return inviteOnly() && isMailAddress(value) ? value : "";
}

/// Whether a request comes from a superuser (operator, admin UI).
function isSuperuser(e) {
  return !!(e.auth && e.auth.collection().name === "_superusers");
}

/// Rejects creating an organization (directly or through a band without
/// one) on an invite-only server; there organizations come from founder
/// invitations only.
function requireOrganizationCreation(e) {
  if (!inviteOnly() || isSuperuser(e)) return;
  throw new ForbiddenError(
    "New organizations need a founder invitation on this server.",
    { organization: new ValidationError("founder_invitation_required", "A founder invitation is needed.") },
  );
}

/// Rejects a sign-up without a valid invitation (`invite` in the body) on an
/// invite-only server. The invitation is redeemed by the app after sign-in.
function requireSignupInvitation(e) {
  if (!inviteOnly() || isSuperuser(e)) return;
  const token = (e.requestInfo().body || {}).invite || "";
  const invites = require(`${__hooks}/lib/invites.js`);
  const invite = invites.findByToken(e.app, String(token));
  if (!invite || invites.status(invite) !== "valid") {
    throw new ForbiddenError(
      "An invitation is needed to create an account on this server.",
      { invite: new ValidationError("invitation_required", "A valid invitation is needed.") },
    );
  }
}

module.exports = {
  mode,
  inviteOnly,
  verificationSetting,
  verificationMode,
  emailVerification,
  track,
  chooseVerification,
  mustConfirm,
  sendConfirmation,
  operatorContactSetting,
  isMailAddress,
  operatorContact,
  isSuperuser,
  requireOrganizationCreation,
  requireSignupInvitation,
};
