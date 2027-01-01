// Only for test/languages_test.dart: prints the texts of every page, mail and
// command as JSON. The files are run with a stand-in for the browser and for
// PocketBase, and every table of texts in them is kept on the way.

$app.rootCmd.addCommand(new Command({
  use: "texts <pb_hooks>",
  run: (cmd, args) => {
    const hooks = args[0];
    const anything = () => {
      const p = new Proxy(function () {}, {
        get: (_, k) => (k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? [][Symbol.iterator] : p),
        apply: () => p, construct: () => p, set: () => true,
      });
      return p;
    };
    const stand = anything();
    const flat = (value, path, out) => {
      if (typeof value === "function") out[path] = { code: String(value) };
      else if (value !== null && typeof value === "object") for (const k of Object.keys(value)) flat(value[k], path ? `${path}.${k}` : k, out);
      else out[path] = { text: String(value) };
      return out;
    };
    // The operator's page puts the texts of its parts together.
    const part = { TEXTS: new Proxy({}, { get: () => ({ errors: {} }) }), views: stand };
    const all = {};
    for (const dir of ["lib", "pages", "setup"]) {
      for (const entry of $os.readDir(`${hooks}/${dir}`)) {
        const name = entry.name();
        if (!name.endsWith(".js") || name === "qrcode.js" || name === "legal_templates.js") continue;
        const source = toString($os.readFile(`${hooks}/${dir}/${name}`));
        const table = /\bconst ([A-Z][A-Z_]*) = (?=\{\n? *de: |\["de")/g;
        if (!table.test(source)) continue;
        const kept = {};
        const names = ["kept", "module", "require", "SSC", "MANAGE", "LEGAL", "LEGAL_TEMPLATES", "document", "window", "navigator", "localStorage", "location", "__hooks", "setInterval", "setTimeout", "Option"];
        try {
          // What comes after the tables may fail here; only they count.
          new Function(...names, `{${source.replace(table, "const $1 = kept.$1 = ")}\n}`)(
            kept, { exports: {} }, () => stand, stand, part, part, {}, stand, stand, { languages: [] }, { getItem: () => null }, { hash: "" }, "", stand, stand, stand);
        } catch (err) {
          kept.failed = { en: String(err) };
        }
        for (const [key, value] of Object.entries(kept)) {
          all[`${dir}/${name} ${key}`] = Array.isArray(value)
            ? { list: value }
            : Object.fromEntries(Object.entries(value).map(([lang, x]) => [lang, flat(x, "", {})]));
        }
      }
    }
    console.log(`TEXTS ${JSON.stringify(all)}`);
  },
}));
