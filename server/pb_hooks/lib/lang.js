// The languages of the server: its pages, mails and commands. Texts for
// another one are missing in no file of LANGUAGES (test/languages_test.dart).
// What the operator writes (lib/legal.js) is not translated.
const LANGUAGES = ["de", "en", "es", "fr", "it"];

/// The language a code such as "fr-CA" or "es_MX.UTF-8" stands for, or "".
function known(code, languages) {
  const short = String(code || "").trim().toLowerCase().split(/[-_.;@]/)[0];
  return (languages || LANGUAGES).indexOf(short) >= 0 ? short : "";
}

/// The same, with English for everything else.
function of(code) {
  return known(code) || "en";
}

/// The language of the server's commands: SSC_LANG=de|en|es|fr|it, otherwise
/// the system's. In containers, which have no language, English.
function lang() {
  for (const name of ["SSC_LANG", "LC_ALL", "LC_MESSAGES", "LANG"]) {
    const value = $os.getenv(name) || "";
    if (value) return of(value);
  }
  return "en";
}

/// The first language of an Accept-Language header that is one of ours, or "".
function accepted(header, languages) {
  for (const entry of String(header || "").split(",")) {
    const found = known(entry, languages);
    if (found) return found;
  }
  return "";
}

/// The language a browser prefers among the ones the pages have.
function ofRequest(e, languages) {
  return accepted(e.request.header.get("Accept-Language"), languages) || "en";
}

/// A number with the decimal sign of the language.
function decimal(text, lang) {
  return lang === "en" ? text : text.replace(".", ",");
}

module.exports = { LANGUAGES, known, of, lang, accepted, ofRequest, decimal };
