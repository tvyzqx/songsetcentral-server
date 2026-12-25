/// <reference path="../pb_data/types.d.ts" />

// Requests for a new organization on an invite-only server (ADR-0079,
// stage 2); the logic is in lib/org_requests.js.

// Says in the log why requests asked for stay off.
onBootstrap((e) => {
  e.next();
  const requests = require(`${__hooks}/lib/org_requests.js`);
  if (requests.requested() && !requests.enabled(e.app)) {
    console.error(
      "SETDING_ORG_REQUESTS=on needs SETDING_REGISTRATION=invite_only, SETDING_OPERATOR_CONTACT " +
        "and SMTP (Settings → Mail settings); requests for organizations stay off.",
    );
  }
});

// Asks for an organization: as the signed-in account, or without an
// account with a name and a mail address.
routerAdd("POST", "/api/setding/organization-requests", (e) =>
  require(`${__hooks}/lib/org_requests.js`).create(e));

// The account's own pending request, and withdrawing it.
routerAdd("GET", "/api/setding/organization-requests/mine", (e) =>
  require(`${__hooks}/lib/org_requests.js`).mine(e), $apis.requireAuth("users"));
routerAdd("DELETE", "/api/setding/organization-requests/mine", (e) =>
  require(`${__hooks}/lib/org_requests.js`).withdraw(e), $apis.requireAuth("users"));

// Expires and deletes old requests now instead of with the daily job.
routerAdd("POST", "/api/setding/organization-requests/sweep", (e) =>
  e.json(200, require(`${__hooks}/lib/org_requests.js`).sweep(e.app)),
  $apis.requireSuperuserAuth());

// The operator's links of the mail: a page that asks, and its button.
routerAdd("GET", "/organization-request/{token}", (e) =>
  require(`${__hooks}/lib/org_requests.js`).decisionPage(e));
routerAdd("POST", "/organization-request/{token}", (e) =>
  require(`${__hooks}/lib/org_requests.js`).decide(e));

// The operator decides in the admin UI by setting the status.
onRecordUpdateRequest((e) =>
  require(`${__hooks}/lib/org_requests.js`).decideInAdminUi(e), "org_requests");

cronAdd("setding_org_requests_sweep", "27 3 * * *", () => {
  const swept = require(`${__hooks}/lib/org_requests.js`).sweep($app);
  if (swept.expired + swept.deleted > 0) {
    $app.logger().info("Organization requests swept", "expired", swept.expired, "deleted", swept.deleted);
  }
});
