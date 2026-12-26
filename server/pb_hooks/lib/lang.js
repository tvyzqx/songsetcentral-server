// The language of the server's commands: SSC_LANG=de|en, otherwise the
// system's. In containers, which have no language, English.
function lang() {
  for (const name of ["SSC_LANG", "LC_ALL", "LC_MESSAGES", "LANG"]) {
    const value = ($os.getenv(name) || "").toLowerCase();
    if (value) return value.indexOf("de") === 0 ? "de" : "en";
  }
  return "en";
}

/// The language a browser prefers, of the two the pages have.
function ofRequest(e) {
  return (e.request.header.get("Accept-Language") || "").toLowerCase().indexOf("de") === 0 ? "de" : "en";
}

module.exports = { lang, ofRequest };
