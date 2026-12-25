/// <reference path="../pb_data/types.d.ts" />

// The mail address of a contact is a hidden field (issue #1618). It was
// only left out of the answer for people who do not edit sets
// (pb_hooks/lib/contacts.js), who could still filter and sort by it and so
// read it character by character. PocketBase refuses a hidden field in the
// filters and sorts of everybody but superusers; the hook shows it to those
// who may see it (ADR-0064 decision 4).
migrate(
  (app) => {
    const contacts = app.findCollectionByNameOrId("contacts");
    contacts.fields.getByName("email").hidden = true;
    app.save(contacts);
  },
  (app) => {
    const contacts = app.findCollectionByNameOrId("contacts");
    contacts.fields.getByName("email").hidden = false;
    app.save(contacts);
  },
);
