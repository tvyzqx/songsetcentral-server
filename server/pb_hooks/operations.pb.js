/// <reference path="../pb_data/types.d.ts" />

// Configuration check, encrypted settings (#1621), automatic backups, log retention, the trusted proxy
// header and the health check for running the server without an installer
// (ADR-0063); the logic is in lib/operations.js.

// Only `serve` needs the configuration; console commands (superuser upsert,
// founder-invite, healthcheck) keep working without it.
onBootstrap((e) => {
  const ops = require(`${__hooks}/lib/operations.js`);
  ops.checkSettingsKey(e.app.encryptionEnv(), ops.serving());
  if (ops.serving()) ops.checkConfiguration();
  e.next();
  if (ops.serving()) {
    ops.encryptStoredSettings(e.app);
    // Bootstrapping opens the database; the migrations of a new version run
    // after it, so this is the moment for the backup before an update.
    require(`${__hooks}/lib/backups.js`).beforeUpdate(e.app);
    ops.applyApplicationSettings(e.app);
    ops.applyMailSettings(e.app);
    ops.applyBackupSettings(e.app);
    ops.applyLogSettings(e.app);
    ops.applyTrustedProxySettings(e.app);
    // `serve` would run them right after this; the setup needs the tables now.
    e.app.runAllMigrations();
    require(`${__hooks}/lib/setup.js`).announce(e.app);
  }
});

//   pocketbase healthcheck [url]      default http://127.0.0.1:8090
// Exit code 0 when the server answers /api/health, 1 otherwise (Docker
// HEALTHCHECK, monitoring).
$app.rootCmd.addCommand(new Command({
  use: "healthcheck [url]",
  short: "Checks that the SongSetCentral server answers its health endpoint",
  silenceUsage: true,
  runE: (cmd, args) => {
    console.log(require(`${__hooks}/lib/operations.js`).healthcheck((args || [])[0]));
  },
}));

//   pocketbase backup [name]          a backup now, also while the server runs
$app.rootCmd.addCommand(new Command({
  use: "backup [name]",
  short: "Saves all data into the backups directory (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    console.log(`backup written: ${require(`${__hooks}/lib/backups.js`).create($app, (args || [])[0])}`);
  },
}));

//   pocketbase restore <name>         only while the server is stopped
$app.rootCmd.addCommand(new Command({
  use: "restore <name>",
  short: "Replaces all data with a backup; stop the server first (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    if (!(args || [])[0]) throw new Error("Usage: restore <name of the backup>");
    console.log(require(`${__hooks}/lib/backups.js`).restore($app, args[0]));
  },
}));

//   pocketbase address <https://…>    the address invitation links start with
$app.rootCmd.addCommand(new Command({
  use: "address <url>",
  short: "Sets the address people reach the server at (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    const url = require(`${__hooks}/lib/setup.js`).cleanAddress((args || [])[0]);
    if (!url) throw new Error("Usage: address https://choir.example.org");
    require(`${__hooks}/lib/operations.js`).saveAddress($app, url);
    console.log(`address: ${url} (restart the server)`);
  },
}));
