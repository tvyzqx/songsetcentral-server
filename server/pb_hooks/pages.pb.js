/// <reference path="../pb_data/types.d.ts" />

// The pages /account and /operator; the logic is in lib/pages.js.

routerAdd("GET", "/account", (e) => require(`${__hooks}/lib/pages.js`).page(e, "account"));
routerAdd("GET", "/operator", (e) => require(`${__hooks}/lib/pages.js`).page(e, "operator"));
routerAdd("GET", "/pages/{file}", (e) => require(`${__hooks}/lib/pages.js`).file(e));
