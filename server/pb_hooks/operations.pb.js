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
    const saved = require(`${__hooks}/lib/backups.js`).beforeUpdate(e.app);
    ops.applyApplicationSettings(e.app);
    ops.applyMailSettings(e.app);
    ops.applyBackupSettings(e.app);
    ops.applyLogSettings(e.app);
    ops.applyTrustedProxySettings(e.app);
    // `serve` would run them right after this; the setup needs the tables now.
    e.app.runAllMigrations();
    require(`${__hooks}/lib/registration.js`).track(e.app);
    require(`${__hooks}/lib/revisions.js`).start(e.app);
    // The backup before an update was made too early for its second copy.
    if (saved) require(`${__hooks}/lib/backup_copies.js`).later(e.app, saved);
    require(`${__hooks}/lib/operator.js`).started(e.app);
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

//   pocketbase backups                the backups here and in the second place
$app.rootCmd.addCommand(new Command({
  use: "backups",
  short: "Lists the backups here and in the second place (SongSetCentral)",
  silenceUsage: true,
  runE: () => {
    const mb = (n) => `${(n / 1048576).toFixed(1)} MB`.padStart(12);
    for (const b of require(`${__hooks}/lib/backups.js`).list($app)) {
      console.log(`${new Date(b.at).toISOString().substring(0, 16).replace("T", " ")}${mb(b.size)}  ${b.name}`);
    }
    for (const c of require(`${__hooks}/lib/backup_copies.js`).all()) {
      console.log(`${c.target.name}${mb(c.size)}  ${c.backup}${c.encrypted ? "  (encrypted)" : ""}`);
    }
  },
}));

//   pocketbase backup-key             shows the key of the encrypted copies
//   pocketbase backup-key set <key>   takes over the key of another computer
$app.rootCmd.addCommand(new Command({
  use: "backup-key [set <key>]",
  short: "Shows or sets the key of the encrypted backup copies (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    const copies = require(`${__hooks}/lib/backup_copies.js`);
    if ((args || [])[0] === "set") {
      copies.saveKey(args.slice(1).join(""));
      console.log("saved");
      return;
    }
    if (!copies.key()) throw new Error("There is no key yet; the first encrypted copy makes one.");
    console.log(copies.grouped(copies.key()));
  },
}));

//   pocketbase trial-restore [name]   really restores a backup, elsewhere
$app.rootCmd.addCommand(new Command({
  use: "trial-restore [name]",
  short: "Restores the newest backup into an empty directory and checks it (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    const r = require(`${__hooks}/lib/trial.js`).run($app, (args || [])[0]);
    if (!r.ok) throw new Error(r.error);
    console.log(`trial restore ok: ${r.backup}${r.from ? ` from ${r.from}` : ""}, ` +
      `${r.counts.users} accounts, ${r.counts.songs} songs, ${r.counts.files} files`);
  },
}));

//   pocketbase check [repair] [json]  checks the data and its files
$app.rootCmd.addCommand(new Command({
  use: "check [repair] [json]",
  short: "Checks references and files, repairs only when asked (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    const check = require(`${__hooks}/lib/check.js`);
    const lang = require(`${__hooks}/lib/lang.js`).lang();
    const words = args || [];
    const result = check.scan($app);
    if (words.indexOf("json") >= 0) console.log(JSON.stringify(result));
    else console.log(check.report(result, lang));
    if (words.indexOf("repair") < 0) return;
    const r = check.repair($app, result.findings);
    console.log(
      lang === "de"
        ? `Repariert: ${r.done}, offen: ${r.left}${r.backup ? `. Sicherung davor: ${r.backup}` : ""}`
        : `Repaired: ${r.done}, left: ${r.left}${r.backup ? `. Backup before: ${r.backup}` : ""}`,
    );
  },
}));

// Every backup, whoever started it, gets its second copy.
onBackupCreate((e) => {
  e.next();
  require(`${__hooks}/lib/backups.js`).created(e.app, e.name);
});

cronAdd("ssc_backup_copy_retry", "*/10 * * * *", () => {
  require(`${__hooks}/lib/backup_copies.js`).retry($app);
});

{
  // SSC_BACKUP_TEST_CRON, Sundays at 04:41 by default. A wrong one would end
  // the program here without an explanation; checkConfiguration gives it.
  const raw = ($os.getenv("SSC_BACKUP_TEST_CRON") || "").trim() || "41 4 * * 0";
  if (raw !== "off" && require(`${__hooks}/lib/operations.js`).isCron(raw)) {
    cronAdd("ssc_trial_restore", raw, () => {
      // A server without a single backup has nothing to try.
      if (require(`${__hooks}/lib/backups.js`).list($app).length === 0) return;
      require(`${__hooks}/lib/trial.js`).run($app);
    });
  }
}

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
