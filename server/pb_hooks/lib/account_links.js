/// <reference path="../../pb_data/types.d.ts" />

// Pages to set a new password and to confirm a mail address (ADR-0016,
// issue #1801). Whoever has the token of the mail may act, as with
// PocketBase's own confirm routes; opening a link changes nothing, because
// mail scanners open links too.

/// The account of a mail's token, or null when the token is invalid, expired
/// or used. Only accounts of people: superusers have the admin UI.
function accountOf(app, token, type) {
  try {
    const record = app.findAuthRecordByToken(token, type);
    if (record.collection().name !== "users") return null;
    // The mail proves access to the address it was sent to, no other.
    return $security.parseUnverifiedJWT(token).email === record.email() ? record : null;
  } catch (_) {
    return null;
  }
}

/// The texts in the language the browser prefers among the app's.
function textsFor(e) {
  const texts = require(`${__hooks}/lib/account_link_texts.js`);
  const accepted = (e.request.header.get("Accept-Language") || "").toLowerCase().split(",");
  for (const entry of accepted) {
    const lang = entry.trim().split(/[-;]/)[0];
    if (texts.LANGUAGES.indexOf(lang) >= 0) return { lang: lang, t: texts.TEXTS[lang] };
  }
  return { lang: "en", t: texts.TEXTS.en };
}

function page(e, status, lang, title, body) {
  // Only the inline style and a form that posts to this page.
  require(`${__hooks}/lib/web.js`).securityHeaders(
    e.response.header(),
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; " +
      "form-action 'self'; frame-ancestors 'none'",
  );
  e.response.header().set("Cache-Control", "no-store");
  const escapeHtml = require(`${__hooks}/lib/invites.js`).escapeHtml;
  return e.html(
    status,
    `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<meta name="robots" content="noindex">` +
      `<title>${escapeHtml(title)} – SongSetCentral</title><style>` +
      `body{font-family:system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5}` +
      `button{padding:.75rem 1.25rem;background:#3f51b5;color:#fff;border:0;border-radius:.5rem;font:inherit;cursor:pointer}` +
      `label{display:block;margin:0 0 1rem}` +
      `input{display:block;width:100%;box-sizing:border-box;font:inherit;padding:.5rem}` +
      `.error{color:#b3261e}.hint{color:#555}` +
      `</style></head><body><h1>${escapeHtml(title)}</h1>${body}` +
      `${require(`${__hooks}/lib/legal.js`).footer(lang)}</body></html>`,
  );
}

function paragraph(text, cssClass) {
  const escapeHtml = require(`${__hooks}/lib/invites.js`).escapeHtml;
  return `<p${cssClass ? ` class="${cssClass}"` : ""}>${escapeHtml(text)}</p>`;
}

/// Shortest and longest password the server takes (PocketBase's default
/// maximum is 71 characters).
function passwordLimits(record) {
  const field = record.collection().fields.getByName("password");
  return { min: field.min || 1, max: field.max || 71 };
}

function resetForm(e, record, error) {
  const { lang, t } = textsFor(e);
  const escapeHtml = require(`${__hooks}/lib/invites.js`).escapeHtml;
  const { min, max } = passwordLimits(record);
  const input = (name, label) =>
    `<label>${escapeHtml(label)}<input type="password" name="${name}" autocomplete="new-password" ` +
    `minlength="${min}" maxlength="${max}" required></label>`;
  return page(
    e,
    error ? 400 : 200,
    lang,
    t.resetTitle,
    (error ? paragraph(error, "error") : "") +
      // The address tells password managers which account this is.
      `<form method="post"><label>${escapeHtml(t.email)}` +
      `<input type="email" autocomplete="username" value="${escapeHtml(record.email())}" readonly></label>` +
      input("password", t.password) +
      input("passwordConfirm", t.passwordConfirm) +
      `<p class="hint">${escapeHtml(t.passwordHint(min))}</p>` +
      `<button type="submit">${escapeHtml(t.resetButton)}</button></form>`,
  );
}

function resetGone(e) {
  const { lang, t } = textsFor(e);
  return page(e, 410, lang, t.goneTitle, paragraph(t.resetGone));
}

/// GET /reset-password/{token}
function resetPage(e) {
  const record = accountOf(e.app, e.request.pathValue("token"), "passwordReset");
  return record ? resetForm(e, record, "") : resetGone(e);
}

/// POST /reset-password/{token}: sets the password. That changes the
/// account's token key, so the link is used up and every session ends.
function reset(e) {
  const token = e.request.pathValue("token");
  const record = accountOf(e.app, token, "passwordReset");
  if (!record) return resetGone(e);
  const { lang, t } = textsFor(e);
  // Not requestInfo().body, which turns a password of digits into a number.
  const password = e.request.postFormValue("password");
  const { min, max } = passwordLimits(record);
  const length = Array.from(password).length;
  if (length < min) return resetForm(e, record, t.passwordHint(min));
  if (length > max) return resetForm(e, record, t.passwordTooLong(max));
  if (password !== e.request.postFormValue("passwordConfirm")) {
    return resetForm(e, record, t.passwordMismatch);
  }
  let done = false;
  e.app.runInTransaction((txApp) => {
    // Read again: the link may have been used meanwhile.
    const account = accountOf(txApp, token, "passwordReset");
    if (!account) return;
    account.setPassword(password);
    // The link came by mail, so the address is confirmed, too.
    account.setVerified(true);
    txApp.save(account);
    done = true;
  });
  if (!done) return resetGone(e);
  return page(e, 200, lang, t.resetDoneTitle, paragraph(t.resetDone));
}

function confirmGone(e) {
  const { lang, t } = textsFor(e);
  return page(e, 410, lang, t.goneTitle, paragraph(t.confirmGone));
}

function confirmed(e) {
  const { lang, t } = textsFor(e);
  return page(e, 200, lang, t.confirmDoneTitle, paragraph(t.confirmDone));
}

/// GET /confirm-email/{token}
function confirmPage(e) {
  const record = accountOf(e.app, e.request.pathValue("token"), "verification");
  if (!record) return confirmGone(e);
  if (record.verified()) return confirmed(e);
  const { lang, t } = textsFor(e);
  const escapeHtml = require(`${__hooks}/lib/invites.js`).escapeHtml;
  return page(
    e,
    200,
    lang,
    t.confirmTitle,
    paragraph(t.confirmQuestion(record.email())) +
      `<form method="post"><button type="submit">${escapeHtml(t.confirmButton)}</button></form>`,
  );
}

/// POST /confirm-email/{token}: the button of the page.
function confirm(e) {
  let done = false;
  e.app.runInTransaction((txApp) => {
    const account = accountOf(txApp, e.request.pathValue("token"), "verification");
    if (!account) return;
    if (!account.verified()) {
      account.setVerified(true);
      txApp.save(account);
    }
    done = true;
  });
  return done ? confirmed(e) : confirmGone(e);
}

module.exports = { resetPage, reset, confirmPage, confirm };
