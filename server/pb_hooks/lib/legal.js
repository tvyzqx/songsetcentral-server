/// <reference path="../../pb_data/types.d.ts" />

// Links to the operator's legal notice and privacy policy (SSC_IMPRINT_URL,
// SSC_PRIVACY_URL). Whoever runs a public server may have to offer both; the
// texts are the operator's own and live wherever the operator puts them.

const LABELS = {
  de: { imprint: "Impressum", privacy: "Datenschutz" },
  en: { imprint: "Legal notice", privacy: "Privacy policy" },
};

const SETTINGS = { imprint: "SSC_IMPRINT_URL", privacy: "SSC_PRIVACY_URL" };

function setting(kind) {
  return ($os.getenv(SETTINGS[kind]) || "").trim();
}

/// A complete web address without user info, spaces or quotes. Everybody gets
/// these links to click, so nothing but http and https.
function isWebAddress(value) {
  return value.length <= 500 && /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?([/?#][^\s"'<>\\]*)?$/.test(value);
}

/// The address of `kind` ("imprint" or "privacy"), or "" when none is set or
/// it is no web address.
function url(kind) {
  const value = setting(kind);
  return isWebAddress(value) ? value : "";
}

/// The settings that are set, but no web address.
function invalidSettings() {
  return Object.keys(SETTINGS)
    .filter((kind) => setting(kind) && !url(kind))
    .map((kind) => SETTINGS[kind]);
}

/// The links as HTML for the foot of a page, or "" without any.
function footer(lang) {
  const escapeHtml = require(`${__hooks}/lib/invites.js`).escapeHtml;
  const labels = LABELS[lang] || LABELS.en;
  const links = Object.keys(SETTINGS)
    .filter((kind) => url(kind))
    .map((kind) => `<a href="${escapeHtml(url(kind))}">${escapeHtml(labels[kind])}</a>`);
  return links.length ? `<footer class="hint"><p>${links.join(" · ")}</p></footer>` : "";
}

module.exports = { url, invalidSettings, footer };
