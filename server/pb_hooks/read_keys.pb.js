/// <reference path="../pb_data/types.d.ts" />

// Read-only keys for a group's own website; the logic is in lib/read_keys.js.

routerAdd("POST", "/api/ssc/read-keys", (e) =>
  require(`${__hooks}/lib/read_keys.js`).create(e), $apis.requireAuth("users"));
routerAdd("POST", "/api/ssc/read-keys/{id}/revoke", (e) =>
  require(`${__hooks}/lib/read_keys.js`).revoke(e), $apis.requireAuth("users"));
routerAdd("GET", "/api/ssc/read/{what}", (e) =>
  require(`${__hooks}/lib/read_keys.js`).read(e));
