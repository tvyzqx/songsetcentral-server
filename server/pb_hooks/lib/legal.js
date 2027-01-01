/// <reference path="../../pb_data/types.d.ts" />

// Legal notice, privacy policy and terms of use of whoever runs the server.
// The operator writes the texts at /operator; the server keeps them and shows
// them at /legal/{kind} and to the app (GET /api/ssc/legal). Whoever already
// has such pages names their addresses instead (SSC_IMPRINT_URL,
// SSC_PRIVACY_URL, SSC_TERMS_URL). A text written here wins over an address.
//
// Everywhere it says that these are the operator's words, not those of the
// makers of the app.

const STATE = "legal";
const KINDS = ["imprint", "privacy", "terms"];
/// The languages an operator writes in. They are not translated: what people
/// agree to is the operator's own wording. Only the frame around it
/// (LABELS, NOTICE) speaks every language of lib/lang.js.
const LANGUAGES = ["de", "en"];
const MAX_LENGTH = 40000;
/// So many agreements the operator sees at once; the search finds the others.
const SHOWN = 200;

const LABELS = {
  de: { imprint: "Impressum", privacy: "Datenschutz", terms: "Nutzungsbedingungen" },
  en: { imprint: "Legal notice", privacy: "Privacy policy", terms: "Terms of use" },
  es: { imprint: "Aviso legal", privacy: "Privacidad", terms: "Condiciones de uso" },
  fr: { imprint: "Mentions légales", privacy: "Confidentialité", terms: "Conditions d'utilisation" },
  it: { imprint: "Note legali", privacy: "Privacy", terms: "Condizioni d'uso" },
};

const NOTICE = {
  de: (host) => `Angaben des Betreibers dieser Zentrale (${host}). Sie stammen nicht vom Anbieter der App.`,
  en: (host) => `Information from the operator of this server (${host}). It does not come from the provider of the app.`,
  es: (host) => `Información del operador de este servidor (${host}). No procede del proveedor de la aplicación.`,
  fr: (host) => `Informations de l'exploitant de ce serveur (${host}). Elles ne viennent pas du fournisseur de l'application.`,
  it: (host) => `Informazioni del gestore di questo server (${host}). Non provengono dal fornitore dell'app.`,
};

const NAMES = { de: "Deutsch", en: "English" };

const SETTINGS = { imprint: "SSC_IMPRINT_URL", privacy: "SSC_PRIVACY_URL", terms: "SSC_TERMS_URL" };

function lib(name) {
  return require(`${__hooks}/lib/${name}.js`);
}

function setting(kind) {
  return ($os.getenv(SETTINGS[kind]) || "").trim();
}

/// A complete web address without user info, spaces or quotes. Everybody gets
/// these links to click, so nothing but http and https.
function isWebAddress(value) {
  return value.length <= 500 && /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?([/?#][^\s"'<>\\]*)?$/.test(value);
}

/// The settings that are set, but no web address.
function invalidSettings() {
  return KINDS.filter((kind) => setting(kind) && !isWebAddress(setting(kind))).map((kind) => SETTINGS[kind]);
}

/// The texts written here for [kind]: {de, en, updated}; null without any.
function written(app, kind) {
  const saved = (lib("state").get(app, STATE) || {})[kind];
  return saved && (saved.de || saved.en) ? saved : null;
}

/// The address of [kind], or "" when the operator has given nothing.
function url(app, kind) {
  if (written(app, kind)) return `${lib("invites").baseUrl(app)}/legal/${kind}`;
  const value = setting(kind);
  return isWebAddress(value) ? value : "";
}

function missing(app) {
  return KINDS.filter((kind) => !url(app, kind));
}

/// Names one wording: another text or address is another version. "" without
/// any. What a person agreed to is kept under it.
function version(app, kind) {
  const text = written(app, kind);
  const what = text ? JSON.stringify([text.de || "", text.en || ""]) : url(app, kind);
  return what ? $security.sha256(what).substring(0, 16) : "";
}

/// GET /api/ssc/legal: what the operator says, for the app to show. Public,
/// because people read it before they make an account.
function documents(app) {
  const all = {};
  for (const kind of KINDS) {
    const address = url(app, kind);
    if (!address) continue;
    const text = written(app, kind);
    all[kind] = {
      url: address,
      version: version(app, kind),
      ...(text ? { texts: Object.fromEntries(LANGUAGES.filter((l) => text[l]).map((l) => [l, text[l]])), updated: text.updated } : {}),
    };
  }
  return all;
}

function invalid(field, code, message) {
  return new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

/// Saves the texts of one kind; empty ones take them away.
function save(app, body) {
  const kind = String(body.kind || "");
  if (!KINDS.includes(kind)) throw invalid("kind", "invalid_kind", "Not imprint, privacy or terms.");
  const next = {};
  for (const lang of LANGUAGES) {
    const text = typeof body[lang] === "string" ? body[lang].replace(/\r\n?/g, "\n").trim() : "";
    if (text.length > MAX_LENGTH) throw invalid(lang, "too_long", `At most ${MAX_LENGTH} characters.`);
    // What the template leaves to fill in stands in brackets.
    if (/\[[^\]]*\]/.test(text)) throw invalid(lang, "placeholders", "Fill in everything in [brackets] first.");
    next[lang] = text;
  }
  const state = lib("state");
  const all = state.get(app, STATE) || {};
  if (next.de || next.en) all[kind] = { ...next, updated: new Date().toISOString() };
  else delete all[kind];
  state.set(app, STATE, all);
}

function escape(text) {
  return lib("invites").escapeHtml(text);
}

/// Escaped text in which addresses can be clicked.
function linked(text) {
  return text
    .split(/(https?:\/\/[^\s<>"')\]]*[^\s<>"')\].,;:!?]|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/)
    .map((part, i) => {
      if (i % 2 === 0) return escape(part);
      const href = part.includes("@") && !/^https?:/.test(part) ? `mailto:${part}` : part;
      return `<a href="${escape(href)}">${escape(part)}</a>`;
    })
    .join("");
}

/// The text as HTML: "# " begins a heading, "- " an entry of a list, an empty
/// line a paragraph. The app reads it the same way (lib/features/legal).
function html(text) {
  return text
    .split(/\n\s*\n/)
    .map((block) => {
      const out = [];
      let list = [];
      let lines = [];
      const flush = () => {
        if (lines.length) out.push(`<p>${lines.map(linked).join("<br>")}</p>`);
        if (list.length) out.push(`<ul>${list.map((x) => `<li>${linked(x)}</li>`).join("")}</ul>`);
        lines = [];
        list = [];
      };
      for (const line of block.split("\n")) {
        const heading = /^#+\s+(.*)$/.exec(line);
        const entry = /^\s*[-*•]\s+(.*)$/.exec(line);
        if (heading) {
          flush();
          out.push(`<h2>${linked(heading[1])}</h2>`);
        } else if (entry) {
          if (lines.length) flush();
          list.push(entry[1]);
        } else if (line.trim()) {
          if (list.length) flush();
          lines.push(line.trim());
        }
      }
      flush();
      return out.join("");
    })
    .join("");
}

/// The language in which [text] is shown to somebody who asked for [asked]:
/// that one, otherwise English, otherwise what there is.
function shownLanguage(text, asked) {
  return [asked, "en", ...LANGUAGES].find((l) => text[l]);
}

/// GET /legal/{kind}
function page(e) {
  const kind = e.request.pathValue("kind");
  const text = KINDS.includes(kind) ? written(e.app, kind) : null;
  if (!text) {
    const other = KINDS.includes(kind) ? url(e.app, kind) : "";
    if (other) return e.redirect(302, other);
    throw new NotFoundError();
  }
  const langs = lib("lang");
  // ?lang= chooses the text; the frame stays in the language of the browser
  // where the operator has no text in it.
  const chosen = langs.known(e.requestInfo().query["lang"]);
  const asked = chosen || langs.ofRequest(e);
  const lang = shownLanguage(text, asked);
  const frame = LANGUAGES.includes(asked) ? lang : asked;
  const second = lang === "de" ? "en" : "de";
  lib("web").securityHeaders(
    e.response.header(),
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  );
  e.response.header().set("Cache-Control", "no-store");
  const host = lib("invites").baseUrl(e.app).replace(/^https?:\/\//, "");
  const title = LABELS[frame][kind];
  return e.html(200, lib("page").frame(
    frame,
    `${escape(title)} – ${escape(host)}`,
    `<p class="hint">${escape(NOTICE[frame](host))}</p><h1>${escape(title)}</h1>` +
      (text[second] ? `<p><a href="/legal/${kind}?lang=${second}" lang="${second}">${NAMES[second]}</a></p>` : "") +
      (frame === lang ? html(text[lang]) : `<div lang="${lang}">${html(text[lang])}</div>`) + footer(frame),
  ));
}

/// The links as HTML for the foot of a page, or "" without any.
function footer(lang) {
  const labels = LABELS[lang] || LABELS.en;
  const links = KINDS
    .map((kind) => [labels[kind], url($app, kind)])
    .filter(([, address]) => address)
    .map(([label, address]) => `<a href="${escape(address)}">${escape(label)}</a>`);
  return links.length ? `<footer class="hint"><p>${links.join(" · ")}</p></footer>` : "";
}

// --- agreeing to the terms ----------------------------------------------------

function agreed(app, userId, wording) {
  return app.countRecords("terms_acceptances", $dbx.hashExp({ user: userId, version: wording })) > 0;
}

/// GET /api/ssc/legal/terms: whether the person agreed to today's wording.
function terms(e) {
  const wording = version(e.app, "terms");
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, { version: wording, accepted: !wording || agreed(e.app, e.auth.id, wording) });
}

/// Notes that the person agreed to today's wording: when, how ("app" or
/// "email"), and the wording itself, should the operator change it later.
function agree(app, userId, way) {
  const wording = version(app, "terms");
  if (!wording || agreed(app, userId, wording)) return;
  app.runInTransaction((txApp) => {
    if (txApp.countRecords("terms_versions", $dbx.hashExp({ version: wording })) === 0) {
      const text = written(txApp, "terms");
      const kept = new Record(txApp.findCollectionByNameOrId("terms_versions"));
      kept.set("version", wording);
      if (text) for (const lang of LANGUAGES) kept.set(lang, text[lang] || "");
      else kept.set("url", url(txApp, "terms"));
      txApp.save(kept);
    }
    const record = new Record(txApp.findCollectionByNameOrId("terms_acceptances"));
    record.set("user", userId);
    record.set("version", wording);
    record.set("way", way);
    txApp.save(record);
  });
}

/// GET /api/ssc/operator/terms?search=…: every wording people agreed to, and
/// who agreed when and how, the latest first.
function agreements(e) {
  const app = e.app;
  const search = String(e.request.url.query().get("search") || "").trim().substring(0, 100).toLowerCase();
  const all = (text, shape, bound) => {
    const found = arrayOf(new DynamicModel(shape));
    app.db().newQuery(text).bind(bound || {}).all(found);
    return Array.from(found);
  };
  const current = version(app, "terms");
  const versions = all(
    "SELECT v.version, v.de, v.en, v.url, v.created, (SELECT COUNT(*) FROM terms_acceptances a WHERE a.version = v.version) AS n " +
      "FROM terms_versions v ORDER BY v.created DESC, v.rowid DESC",
    { version: "", de: "", en: "", url: "", created: "", n: 0 },
  );
  const who = "FROM terms_acceptances a JOIN users u ON u.id = a.user " +
    "WHERE ({:q} = '' OR instr(lower(u.name), {:q}) > 0 OR instr(lower(u.email), {:q}) > 0)";
  const people = all(
    `SELECT u.name, u.email, a.version, a.way, a.created ${who} ORDER BY a.created DESC, a.rowid DESC LIMIT ${SHOWN}`,
    { name: "", email: "", version: "", way: "", created: "" }, { q: search },
  );
  const total = all(`SELECT COUNT(*) AS n ${who}`, { n: 0 }, { q: search })[0].n;
  e.response.header().set("Cache-Control", "no-store");
  return e.json(200, {
    current,
    accounts: app.countRecords("users"),
    agreed: current ? app.countRecords("terms_acceptances", $dbx.hashExp({ version: current })) : 0,
    versions: versions.map((v) => ({
      version: v.version, current: v.version === current, created: v.created, people: Number(v.n), url: v.url,
      texts: Object.fromEntries(LANGUAGES.filter((l) => v[l]).map((l) => [l, v[l]])),
    })),
    total: Number(total),
    people: people.map((p) => ({ name: p.name, email: p.email, version: p.version, way: p.way, created: p.created })),
  });
}

/// The terms for the page behind the link in a mail: {version, html}; null
/// when the operator has none.
function forPage(app, lang) {
  const wording = version(app, "terms");
  if (!wording) return null;
  const text = written(app, "terms");
  const host = lib("invites").baseUrl(app).replace(/^https?:\/\//, "");
  const shown = LABELS[lang] ? lang : "en";
  const own = text && shownLanguage(text, shown);
  return {
    version: wording,
    html: `<p class="hint">${escape(NOTICE[shown](host))}</p>` + (text
      ? `<div class="terms" tabindex="0" role="region" aria-label="${escape(LABELS[shown].terms)}" lang="${own}">${html(text[own])}</div>`
      : `<p><a href="${escape(url(app, "terms"))}" target="_blank" rel="noopener">${escape(LABELS[shown].terms)}</a></p>`),
  };
}

/// POST /api/ssc/legal/terms: agrees to the wording the person has read. If it
/// has changed meanwhile, they have to read the new one.
function accept(e) {
  const wording = version(e.app, "terms");
  const read = String((e.requestInfo().body || {}).version || "");
  if (!wording || read !== wording) {
    throw new ApiError(409, "The terms have changed; read them again.", {
      version: new ValidationError("outdated", "The terms have changed; read them again."),
    });
  }
  agree(e.app, e.auth.id, "app");
  return e.json(200, { version: wording, accepted: true });
}

module.exports = { KINDS, LABELS, url, missing, version, invalidSettings, documents, save, page, footer, terms, accept, agree, agreements, forPage };
