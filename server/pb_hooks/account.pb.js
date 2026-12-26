/// <reference path="../pb_data/types.d.ts" />

// The person's own account; the logic is in lib/account.js, the page in
// pages/account.*.

routerAdd("POST", "/api/ssc/account/sign-out-everywhere", (e) =>
  require(`${__hooks}/lib/account.js`).signOutEverywhere(e), $apis.requireAuth("users"));
routerAdd("GET", "/api/ssc/account/data", (e) =>
  require(`${__hooks}/lib/account.js`).data(e), $apis.requireAuth("users"));
