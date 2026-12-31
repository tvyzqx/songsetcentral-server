/// <reference path="../pb_data/types.d.ts" />

// Registration mode and email verification set by the server operator
// (ADR-0024); the logic is in lib/registration.js.

// Explains the effective settings in the log; a requested verification
// without SMTP stays off so nobody is locked out.
onBootstrap((e) => {
  e.next();
  const reg = require(`${__hooks}/lib/registration.js`);
  if (reg.verificationRequested() && reg.emailVerification(e.app) === "off") {
    console.error(
      "SSC_EMAIL_VERIFICATION=required needs SMTP (Settings → Mail settings); " +
        "email verification stays off.",
    );
  }
  const contact = reg.operatorContactSetting();
  if (contact && !reg.isMailAddress(contact)) {
    console.error(
      "SSC_OPERATOR_CONTACT is not a mail address; the app offers no request for an organization.",
    );
  }
  for (const name of require(`${__hooks}/lib/legal.js`).invalidSettings()) {
    console.error(`${name} is not a web address (https://…); the link is not shown.`);
  }
});

// Settings the app needs before signing in or up.
routerAdd("GET", "/api/ssc/config", (e) => {
  const reg = require(`${__hooks}/lib/registration.js`);
  const contact = reg.operatorContact();
  const legal = require(`${__hooks}/lib/legal.js`);
  return e.json(200, {
    // Lets the app tell a SongSetCentral server from any other address.
    product: "songsetcentral",
    // An empty server has to be set up first (lib/setup.js).
    ...(require(`${__hooks}/lib/setup.js`).pending(e.app) ? { setup: true } : {}),
    // Whom to ask for a new organization on an invite-only server
    // (ADR-0079); left out when the operator set none.
    ...(contact ? { operatorContact: contact } : {}),
    // Whether the server takes requests for organizations (ADR-0079,
    // stage 2); left out when it does not.
    ...(require(`${__hooks}/lib/org_requests.js`).enabled(e.app) ? { organizationRequests: true } : {}),
    // The operator's legal notice, privacy policy and terms; left out when
    // there are none. The texts: GET /api/ssc/legal.
    ...Object.fromEntries(legal.KINDS.map((k) => [`${k}Url`, legal.url(e.app, k)]).filter(([, url]) => url)),
    registration: reg.mode(),
    // Who may have a private library; also tells the app that the server
    // knows the switches of the groups.
    privateLibraries: require(`${__hooks}/lib/private.js`).settings(e.app).mode,
    // Who may show a set to guests without an account.
    guestSets: require(`${__hooks}/lib/guest_sets.js`).mode(e.app),
    // Who decides whether members may copy songs into their own library.
    copies: require(`${__hooks}/lib/copies.js`).mode(e.app),
    emailVerification: reg.emailVerification(e.app),
    // Lowest app version this server accepts (ADR-0029).
    minClientVersion: require(`${__hooks}/lib/compat.js`).minClientVersion(),
    // Version deployed with make server-release (git workflow section 10).
    serverVersion: require(`${__hooks}/lib/compat.js`).serverVersion(),
    // Newest app release, for the update hint (ADR-0036).
    latestClientVersion: require(`${__hooks}/lib/compat.js`).latestClientVersion(),
    // Base of links to sets and songs (ADR-0065): the web client's URL when
    // it is installed, so a link opens in a browser too, else the server's.
    linkBase: require(`${__hooks}/lib/web.js`).available()
      ? require(`${__hooks}/lib/web.js`).webUrl()
      : require(`${__hooks}/lib/invites.js`).baseUrl(e.app),
  });
});

// Sign-up only with a valid invitation on an invite-only server, and only
// with first and last name (ADR-0062).
onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/registration.js`).requireSignupInvitation(e);
  require(`${__hooks}/lib/names.js`).check(e, true);
  e.next();
}, "users");

// Sends the verification mail right after sign-up when it is required.
onRecordAfterCreateSuccess((e) => {
  e.next();
  const reg = require(`${__hooks}/lib/registration.js`);
  if (reg.emailVerification(e.app) !== "required" || e.record.verified()) return;
  try {
    $mails.sendRecordVerification(e.app, e.record);
  } catch (err) {
    e.app.logger().error("Sending the verification mail failed", "error", String(err));
  }
}, "users");

// No sign-in or session refresh with an unconfirmed address when
// verification is required; the mail is sent again.
onRecordAuthRequest((e) => {
  const reg = require(`${__hooks}/lib/registration.js`);
  if (reg.emailVerification(e.app) === "required" && !e.record.verified()) {
    try {
      $mails.sendRecordVerification(e.app, e.record);
    } catch (err) {
      e.app.logger().error("Sending the verification mail failed", "error", String(err));
    }
    throw new ForbiddenError("Please confirm your email address first.", {
      email: new ValidationError("email_not_verified", "The email address is not confirmed."),
    });
  }
  e.next();
}, "users");

// Organizations are created directly only on open servers.
onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/registration.js`).requireOrganizationCreation(e);
  e.next();
}, "organizations");

// Founder invitation for a new organization (server operator, ADR-0024):
//   pocketbase founder-invite "Music school" --dir=… --hooksDir=… --migrationsDir=…
$app.rootCmd.addCommand(new Command({
  use: "founder-invite [organization name]",
  short: "Creates a one-time invitation that founds an organization (SongSetCentral)",
  run: (cmd, args) => {
    const name = (args || []).join(" ").trim();
    if (!name) throw new Error("Usage: founder-invite <organization name>");
    const invites = require(`${__hooks}/lib/invites.js`);
    const r = invites.createFounder($app, name, invites.baseUrl($app));
    console.log(JSON.stringify(r));
  },
}));
