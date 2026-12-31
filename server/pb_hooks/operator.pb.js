/// <reference path="../pb_data/types.d.ts" />

// For whoever runs the server; the logic is in lib/operator.js and
// lib/manage.js, the page in
// pages/operator.*, the checks in lib/diagnose.js.

routerAdd("GET", "/api/ssc/operator/status", (e) =>
  require(`${__hooks}/lib/operator.js`).status(e), $apis.requireSuperuserAuth());
routerAdd("GET", "/api/ssc/operator/organizations", (e) =>
  require(`${__hooks}/lib/manage.js`).list(e), $apis.requireSuperuserAuth());
routerAdd("GET", "/api/ssc/operator/organizations/{id}", (e) =>
  require(`${__hooks}/lib/manage.js`).show(e), $apis.requireSuperuserAuth());
routerAdd("GET", "/api/ssc/operator/accounts", (e) =>
  require(`${__hooks}/lib/manage.js`).accounts(e), $apis.requireSuperuserAuth());
routerAdd("GET", "/api/ssc/operator/reports", (e) =>
  require(`${__hooks}/lib/content_reports.js`).list(e), $apis.requireSuperuserAuth());
routerAdd("GET", "/api/ssc/operator/terms", (e) =>
  require(`${__hooks}/lib/legal.js`).agreements(e), $apis.requireSuperuserAuth());
routerAdd("POST", "/api/ssc/operator/{action}", (e) =>
  require(`${__hooks}/lib/operator.js`).act(e), $apis.requireSuperuserAuth());

// A check that runs right now looks whether it gets through (its own token).
routerAdd("POST", "/api/ssc/diagnose/echo", (e) => require(`${__hooks}/lib/diagnose.js`).echo(e));

//   pocketbase diagnose               what is wrong with this server?
$app.rootCmd.addCommand(new Command({
  use: "diagnose",
  short: "Checks address, https, proxy, realtime, mail, disk, clock and backups (SongSetCentral)",
  silenceUsage: true,
  runE: () => {
    const diagnose = require(`${__hooks}/lib/diagnose.js`);
    const lang = require(`${__hooks}/lib/lang.js`).lang();
    const list = diagnose.run($app, lang);
    console.log("\n" + diagnose.report(list, lang));
    // For scripts: 1 when something is broken. The text above says it all.
    if (list.some((c) => c.level === "error")) $os.exit(1);
  },
}));

//   pocketbase test-mail <address>    sends one mail there
$app.rootCmd.addCommand(new Command({
  use: "test-mail <address>",
  short: "Sends a test mail (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    const to = String((args || [])[0] || "");
    if (!require(`${__hooks}/lib/registration.js`).isMailAddress(to)) throw new Error("Usage: test-mail <address>");
    if (!$app.settings().smtp.enabled) throw new Error("No mail server is configured (/operator → Operation, or SSC_SMTP_HOST).");
    require(`${__hooks}/lib/mails.js`).test($app, to, require(`${__hooks}/lib/lang.js`).lang());
    console.log("sent");
  },
}));

//   pocketbase password-link <address>   when there is no mail server
$app.rootCmd.addCommand(new Command({
  use: "password-link <address>",
  short: "Shows a link with which this person sets a new password (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    let user = null;
    try {
      user = $app.findAuthRecordByEmail("users", String((args || [])[0] || ""));
    } catch (_) {
      throw new Error("There is no account with this address.");
    }
    const minutes = Math.round(user.collection().passwordResetToken.duration / 60);
    console.log(`${require(`${__hooks}/lib/invites.js`).baseUrl($app)}/reset-password/${user.newPasswordResetToken()}`);
    console.log(`valid for ${minutes} minutes; give it only to this person`);
  },
}));
