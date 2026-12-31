/// <reference path="../pb_data/types.d.ts" />

// What the operator says about the server (lib/legal.js) and reports of
// content that infringes rights (lib/content_reports.js).

routerAdd("GET", "/api/ssc/legal", (e) =>
  e.json(200, require(`${__hooks}/lib/legal.js`).documents(e.app)));
routerAdd("GET", "/legal/{kind}", (e) => require(`${__hooks}/lib/legal.js`).page(e));
routerAdd("GET", "/api/ssc/legal/terms", (e) =>
  require(`${__hooks}/lib/legal.js`).terms(e), $apis.requireAuth("users"));
routerAdd("POST", "/api/ssc/legal/terms", (e) =>
  require(`${__hooks}/lib/legal.js`).accept(e), $apis.requireAuth("users"));

routerAdd("POST", "/api/ssc/content-reports", (e) =>
  require(`${__hooks}/lib/content_reports.js`).report(e), $apis.requireAuth("users"));

cronAdd("ssc_content_reports_sweep", "27 3 * * *", () => require(`${__hooks}/lib/content_reports.js`).sweep($app));
