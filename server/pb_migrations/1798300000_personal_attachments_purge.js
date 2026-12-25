/// <reference path="../pb_data/types.d.ts" />

// The owner of a personal PDF (ADR-0083, #1720) may delete it permanently
// from the trash, as organization admins and librarians may purge a band
// attachment (ADR-0070): `purged` is no longer refused by the update rule.
// The trash hook (lib/trash.js) only takes it on a deleted record, clears
// the file and never undoes it.

function replaceInRule(rule, from, to) {
  const i = rule === null ? -1 : rule.indexOf(from);
  if (i < 0) throw new Error(`Rule does not contain: ${from}`);
  return rule.slice(0, i) + to + rule.slice(i + from.length);
}

const LOCKED = " && @request.body.purged:changed = false";

migrate(
  (app) => {
    const personal = app.findCollectionByNameOrId("personal_attachments");
    personal.updateRule = replaceInRule(personal.updateRule, LOCKED, "");
    app.save(personal);
  },
  (app) => {
    const personal = app.findCollectionByNameOrId("personal_attachments");
    const at = " && organization.deleted = false";
    personal.updateRule = replaceInRule(personal.updateRule, at, LOCKED + at);
    app.save(personal);
  },
);
