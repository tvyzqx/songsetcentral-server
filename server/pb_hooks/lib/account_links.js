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
    require(`${__hooks}/lib/page.js`).frame(
      lang,
      `${escapeHtml(title)} – SongSetCentral`,
      `<h1>${escapeHtml(title)}</h1>${body}${require(`${__hooks}/lib/legal.js`).footer(lang)}`,
    ),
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
  return record.verified() ? confirmed(e) : confirmForm(e, record, 200, "");
}

/// Asks whether the address is right and, when the operator has terms of
/// use, for the agreement to them. One button does both.
function confirmForm(e, record, status, error) {
  const { lang, t } = textsFor(e);
  const escapeHtml = require(`${__hooks}/lib/invites.js`).escapeHtml;
  const terms = require(`${__hooks}/lib/legal.js`).forPage(e.app, lang);
  return page(
    e,
    status,
    lang,
    t.confirmTitle,
    (error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : "") +
      paragraph(t.confirmQuestion(record.email())) +
      (terms ? `<h2>${escapeHtml(t.termsTitle)}</h2>${terms.html}` : "") +
      `<form method="post">` +
      (terms
        ? `<input type="hidden" name="terms" value="${escapeHtml(terms.version)}">` +
          `<label class="check"><input type="checkbox" name="agree" value="yes" required><span>${escapeHtml(t.termsAgree)}</span></label>`
        : "") +
      `<button type="submit">${escapeHtml(terms ? t.confirmAgreeButton : t.confirmButton)}</button></form>`,
  );
}

/// POST /confirm-email/{token}: the button of the page.
function confirm(e) {
  const token = e.request.pathValue("token");
  const record = accountOf(e.app, token, "verification");
  if (!record) return confirmGone(e);
  if (record.verified()) return confirmed(e);
  const legal = require(`${__hooks}/lib/legal.js`);
  const wording = legal.version(e.app, "terms");
  if (wording) {
    const { t } = textsFor(e);
    // Only what the person had in front of them counts.
    if (e.request.postFormValue("terms") !== wording) return confirmForm(e, record, 409, t.termsChanged);
    if (e.request.postFormValue("agree") !== "yes") return confirmForm(e, record, 400, t.termsMissing);
  }
  let done = false;
  e.app.runInTransaction((txApp) => {
    const account = accountOf(txApp, token, "verification");
    if (!account) return;
    if (!account.verified()) {
      account.setVerified(true);
      txApp.save(account);
      if (wording) legal.agree(txApp, account.id, "email");
    }
    done = true;
  });
  return done ? confirmed(e) : confirmGone(e);
}

module.exports = { resetPage, reset, confirmPage, confirm };
