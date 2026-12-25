/// <reference path="../pb_data/types.d.ts" />

// The links in the mails to reset a password and to confirm an address open
// the server's own pages (pb_hooks/account_links.pb.js) instead of
// PocketBase's in the admin UI, which hosts restrict (ADR-0014, issue
// #1801). Only the link is replaced, so a text the operator changed stays.
// Superusers keep the admin UI's pages.
const LINKS = [
  ["resetPasswordTemplate", "/_/#/auth/confirm-password-reset/", "/reset-password/"],
  ["verificationTemplate", "/_/#/auth/confirm-verification/", "/confirm-email/"],
];

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    for (const [template, from, to] of LINKS) {
      users[template].body = users[template].body.split(from).join(to);
    }
    app.save(users);
  },
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    for (const [template, from, to] of LINKS) {
      users[template].body = users[template].body.split(to).join(from);
    }
    app.save(users);
  },
);
