/// <reference path="../pb_data/types.d.ts" />

// Pages of the links in account mails (ADR-0016, issue #1801): PocketBase's
// own pages are in the admin UI, which hosts restrict (ADR-0014). The logic
// is in lib/account_links.js; the migration 1798400000_account_mail_links.js
// points the mails here.

// A new password: the form, and its button.
routerAdd("GET", "/reset-password/{token}", (e) =>
  require(`${__hooks}/lib/account_links.js`).resetPage(e));
routerAdd("POST", "/reset-password/{token}", (e) =>
  require(`${__hooks}/lib/account_links.js`).reset(e));

// Confirming the mail address: a page that asks, and its button.
routerAdd("GET", "/confirm-email/{token}", (e) =>
  require(`${__hooks}/lib/account_links.js`).confirmPage(e));
routerAdd("POST", "/confirm-email/{token}", (e) =>
  require(`${__hooks}/lib/account_links.js`).confirm(e));
