/// <reference path="../pb_data/types.d.ts" />

// Account mails that could not be sent wait here for another try
// (pb_hooks/lib/mails.js). Only which mail for which account: the link in it
// is made anew for every try, so no valid link is ever stored. No
// collection, so nobody reaches it through the API.
migrate((app) => {
  app
    .db()
    .newQuery(
      "CREATE TABLE ssc_mail_queue (kind TEXT NOT NULL, user TEXT NOT NULL, email TEXT NOT NULL, " +
        "tries INTEGER NOT NULL, created INTEGER NOT NULL, next INTEGER NOT NULL, PRIMARY KEY (kind, user))",
    )
    .execute();
});
