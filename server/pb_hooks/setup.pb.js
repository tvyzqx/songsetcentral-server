/// <reference path="../pb_data/types.d.ts" />

// Setting up a new server in the browser; the logic is in lib/setup.js;
// operations.pb.js shows the code at the start.

routerAdd("POST", "/api/ssc/setup", (e) => require(`${__hooks}/lib/setup.js`).run(e));
routerAdd("GET", "/setup", (e) => require(`${__hooks}/lib/setup.js`).file(e, ""));
routerAdd("GET", "/setup/{file}", (e) =>
  require(`${__hooks}/lib/setup.js`).file(e, e.request.pathValue("file")));

// The start page of an empty server leads to the setup.
routerUse((e) => {
  if (e.request.method === "GET" && (e.request.url.path || "") === "/" &&
    require(`${__hooks}/lib/setup.js`).pending(e.app)) {
    return e.redirect(302, "/setup");
  }
  return e.next();
});
