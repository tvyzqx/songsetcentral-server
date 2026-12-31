/// <reference path="../../pb_data/types.d.ts" />

// The pages in the browser beside the setup: /account for everybody with an
// account, /operator for whoever runs the server, /setlist for guests who sing
// along (lib/guest_sets.js). Plain files; everything
// they show comes from the API with the rights of the person signed in.

const TYPES = { html: "text/html", css: "text/css", js: "text/javascript" };
const FILES = ["pages.css", "common.js", "account.js", "manage.js", "operator.js", "legal.js", "legal_templates.js", "setlist.css", "setlist.js"];
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; " +
  "base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function send(e, name) {
  const h = e.response.header();
  require(`${__hooks}/lib/web.js`).securityHeaders(h, CSP);
  h.set("Cache-Control", "no-store");
  const type = TYPES[name.split(".").pop()];
  return e.blob(200, `${type}; charset=utf-8`, $os.readFile(`${__hooks}/pages/${name}`));
}

/// GET /account, GET /operator, GET /setlist
function page(e, name) {
  return send(e, `${name}.html`);
}

/// GET /pages/{file}
function file(e) {
  const name = e.request.pathValue("file");
  if (FILES.indexOf(name) < 0) throw new NotFoundError();
  return send(e, name);
}

module.exports = { page, file };
