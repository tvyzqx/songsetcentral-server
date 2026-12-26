/// <reference path="../pb_data/types.d.ts" />

// Moving one organization to another server; the logic is in lib/transfer.js.

//   pocketbase org-export <name or id> [file.tar] [without-private]
$app.rootCmd.addCommand(new Command({
  use: "org-export <name or id> [file.tar] [without-private]",
  short: "Saves one organization with everything in it into a file (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    const words = (args || []).filter((a) => a !== "without-private");
    if (!words[0]) throw new Error("Usage: org-export <name or id> [file.tar] [without-private]");
    const r = require(`${__hooks}/lib/transfer.js`).exportTo(
      $app, words[0], words[1] || "", words.length === (args || []).length,
    );
    console.log(`exported: ${r.name}, ${r.records} records, ${r.files} files → ${r.path}`);
    if (r.missing > 0) console.log(`${r.missing} files are missing on this server, see: check`);
  },
}));

//   pocketbase org-import <file.tar> [link-accounts]
$app.rootCmd.addCommand(new Command({
  use: "org-import <file.tar> [link-accounts]",
  short: "Takes over an organization from another server (SongSetCentral)",
  silenceUsage: true,
  runE: (cmd, args) => {
    if (!(args || [])[0]) throw new Error("Usage: org-import <file.tar> [link-accounts]");
    let r = null;
    try {
      r = require(`${__hooks}/lib/transfer.js`).importFrom($app, args[0], args[1] === "link-accounts");
    } finally {
      // The copy zentrale.sh brought into the container: it is full of
      // personal data and nobody could delete it there.
      if (args[0] === `${$app.dataDir()}/backups/import.tar`) $os.remove(args[0]);
    }
    console.log(
      `imported: ${r.name}, ${r.records} records, ${r.files} files, ${r.created} new accounts, ${r.linked} existing ones` +
        (r.dropped ? `, ${r.dropped} records of people who left were not taken over` : ""),
    );
    if (r.created > 0) console.log("New accounts have no password yet: “Forgot password” in the app, or the command password-link.");
  },
}));
