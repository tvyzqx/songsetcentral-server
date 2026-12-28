"use strict";
(() => {
  const { h, t, action, signInForm, table, date, size } = SSC;
  const me = SSC.session("_superusers");

  const TEXTS = {
    de: {
      title: "Betrieb der Zentrale",
      intro: "Für alle, die diese Zentrale betreiben. Melde dich mit dem Zugang zur Verwaltung an, nicht mit deinem SongSetCentral-Konto.",
      how: "Noch keinen Zugang? Linux: sudo songsetcentral admin DEINE@MAIL. Docker: docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert DEINE@MAIL PASSWORT",
      privacy: "Diese Seite zeigt nur Zahlen und Zustände, nichts aus den Gruppen.",
      overview: "Überblick", version: "Version", address: "Adresse", since: "Läuft seit", counts: "Bestand",
      countsText: (c) => `Organisationen: ${c.organizations}, Gruppen: ${c.groups}, Konten: ${c.accounts}, Stücke: ${c.songs}`,
      disk: "Speicherplatz", database: "Datenbank", files: "Noten und Dateien", backups: "Sicherungen", free: "Frei", unknown: "nicht bekannt (Container)",
      check: "Prüfung", checkText: "Prüft Adresse, https, Proxy, Echtzeit, E-Mail, Schreibrechte, Platz und Uhrzeit und sagt, was zu tun ist.",
      startCheck: "Jetzt prüfen", realtime: "Echtzeit im Browser", realtimeOk: "Änderungen kommen in diesem Browser sofort an.",
      realtimeBad: "Die offene Leitung kommt in diesem Browser nicht an.", realtimeFix: "Der Proxy hält Antworten zurück. nginx: proxy_buffering off; und proxy_read_timeout 360s;",
      levels: { ok: "in Ordnung", hint: "Hinweis", warn: "Warnung", error: "Fehler" },
      last: "Letzte Sicherung", schedule: "Zeitplan", scheduleOff: "ausgeschaltet", keep: (cron, n) => `${cron} (die letzten ${n} bleiben)`,
      copy: "Zweite Kopie", copyNone: "keine eingerichtet", copyOk: (d) => `zuletzt ${d}`, copyBad: "fehlgeschlagen", copyWaits: "folgt gleich", encrypted: "verschlüsselt",
      trial: "Probe-Wiederherstellung", trialNone: "noch keine", none: "noch keine",
      backupNow: "Jetzt sichern", tryNow: "Wiederherstellung proben", all: (n) => `Alle Sicherungen (${n})`, cName: "Name", cWhen: "Wann", cSize: "Größe",
      trialOk: (r) => `Gelungen: ${r.counts.users} Konten, ${r.counts.songs} Stücke und ${r.counts.files} Dateien sind vollständig.`,
      mail: "E-Mail", mailOff: "Kein Postfach eingetragen. „Passwort vergessen“ funktioniert so nicht.", mailSent: "Zuletzt verschickt", mailFailed: "Zuletzt fehlgeschlagen", mailWaiting: "Warten auf einen neuen Versuch",
      mailTest: "Testmail an mich", mailTestOk: (m) => `Verschickt an ${m}. Sieh auch im Spam-Ordner nach.`,
      own: "Private Bibliotheken", ownText: "Damit gleichen Personen ihre eigenen Stücke zwischen ihren Geräten ab. Andere sehen sie nicht. Wer die Datenbank verwaltet, kann technisch trotzdem hineinsehen.",
      ownWho: "Wer darf das?", ownModes: { off: "Niemand", on: "Jede Person mit Konto", organizations: "Jede Organisation entscheidet" },
      ownOrgs: "Der Schalter für die Organisationen steht in der App und ist anfangs aus. Es reicht, wenn eine Organisation es erlaubt.",
      ownLimit: "Speicherplatz je Person (MB)", ownSave: "Speichern",
      ownCount: "Bestand", ownCountText: (o) => `${o.count}, zusammen ${size(o.usedBytes)}`,
      ownEnding: "Laufen aus", ownEndingText: "Niemand erlaubt sie mehr. Sie lassen sich noch höchstens 30 Tage lesen und auf Geräte abgleichen, dann werden sie hier gelöscht.",
      ownDelete: "Sofort löschen", ownAsk: (n) => `${n} private Bibliotheken jetzt endgültig von der Zentrale löschen? Auf den Geräten bleibt, was dort schon abgeglichen ist. Ältere Sicherungen enthalten sie weiter.`,
      ownWord: "LÖSCHEN", ownType: (w) => `Zur Bestätigung ${w} eingeben:`,
      guests: "Mitsingen für Gäste", guestsText: "Gibt eine Setliste für einige Stunden zum Mitlesen frei, ohne App und ohne Konto. Nur für den privaten Rahmen: Liedtexte sind meist geschützt, und der Schalter gibt niemandem Rechte daran.",
      guestsWho: "Wer darf freigeben?", guestsModes: { off: "Niemand", on: "Alle, die Setlisten planen", organizations: "Jede Organisation entscheidet" },
      guestsOrgs: "Der Schalter für die Organisationen steht in der App und ist anfangs aus. „Niemand“ beendet laufende Freigaben sofort.", guestsCount: "Gerade frei",
      errorsTitle: "Fehler", errorsText: "Probleme der Zentrale aus den letzten Tagen, ohne Namen und Inhalte.", noErrors: "Keine Fehler.", cWhat: "Was", cWhy: "Meldung", cCount: "Anzahl",
      reload: "Neu laden",
    },
    en: {
      title: "Running the server",
      intro: "For everybody who runs this server. Sign in with the access to the administration, not with your SongSetCentral account.",
      how: "No access yet? Linux: sudo songsetcentral admin YOUR@MAIL. Docker: docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert YOUR@MAIL PASSWORD",
      privacy: "This page shows only numbers and states, nothing from the groups.",
      overview: "Overview", version: "Version", address: "Address", since: "Running since", counts: "Contents",
      countsText: (c) => `Organizations: ${c.organizations}, groups: ${c.groups}, accounts: ${c.accounts}, songs: ${c.songs}`,
      disk: "Disk space", database: "Database", files: "Scores and files", backups: "Backups", free: "Free", unknown: "not known (container)",
      check: "Check", checkText: "Checks address, https, proxy, realtime, email, write access, space and clock, and says what to do.",
      startCheck: "Check now", realtime: "Realtime in the browser", realtimeOk: "Changes arrive in this browser at once.",
      realtimeBad: "The open line does not arrive in this browser.", realtimeFix: "The proxy holds answers back. nginx: proxy_buffering off; and proxy_read_timeout 360s;",
      levels: { ok: "fine", hint: "note", warn: "warning", error: "error" },
      last: "Latest backup", schedule: "Schedule", scheduleOff: "turned off", keep: (cron, n) => `${cron} (the last ${n} stay)`,
      copy: "Second copy", copyNone: "not set up", copyOk: (d) => `last ${d}`, copyBad: "failed", copyWaits: "follows soon", encrypted: "encrypted",
      trial: "Trial restore", trialNone: "none yet", none: "none yet",
      backupNow: "Back up now", tryNow: "Try a restore", all: (n) => `All backups (${n})`, cName: "Name", cWhen: "When", cSize: "Size",
      trialOk: (r) => `It worked: ${r.counts.users} accounts, ${r.counts.songs} songs and ${r.counts.files} files are complete.`,
      mail: "Email", mailOff: "No mailbox is configured. “Forgot password” does not work like this.", mailSent: "Last sent", mailFailed: "Last failure", mailWaiting: "Waiting for another try",
      mailTest: "Test mail to me", mailTestOk: (m) => `Sent to ${m}. Look in the spam folder, too.`,
      own: "Private libraries", ownText: "With them people sync their own songs between their devices. Nobody else sees them. Whoever runs the database can technically look inside all the same.",
      ownWho: "Who may?", ownModes: { off: "Nobody", on: "Everybody with an account", organizations: "Each organization decides" },
      ownOrgs: "The switch for the organizations is in the app and off at first. One organization that allows it is enough.",
      ownLimit: "Space per person (MB)", ownSave: "Save",
      ownCount: "Contents", ownCountText: (o) => `${o.count}, together ${size(o.usedBytes)}`,
      ownEnding: "Ending", ownEndingText: "Nobody allows them any more. They can be read and synced to devices for at most 30 more days, then they are deleted here.",
      ownDelete: "Delete now", ownAsk: (n) => `Delete ${n} private libraries from the server for good, now? What is on the devices already stays there. Older backups still contain them.`,
      ownWord: "DELETE", ownType: (w) => `Type ${w} to confirm:`,
      guests: "Singing along for guests", guestsText: "Shows a set to guests for some hours, without the app and without an account. For private occasions only: most lyrics are protected, and this switch gives nobody rights to them.",
      guestsWho: "Who may do that?", guestsModes: { off: "Nobody", on: "Everybody who plans sets", organizations: "Each organization decides" },
      guestsOrgs: "The switch for the organizations is in the app and off at first. “Nobody” ends what is shown at the moment at once.", guestsCount: "Shown right now",
      errorsTitle: "Errors", errorsText: "Problems of the server in the last days, without names and contents.", noErrors: "No errors.", cWhat: "What", cWhy: "Message", cCount: "Count",
      reload: "Reload",
    },
  };

  const badge = (level, text) => h(`span.state.${level === "hint" ? "warn" : level}`, {}, text || t().levels[level]);
  const post = (name, more) => me.api("POST", `/api/ssc/operator/${name}`, { lang: SSC.lang, ...more });
  const facts = (pairs) => h("dl", {}, pairs.filter(Boolean).map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]).flat());

  async function draw(main) {
    if (!me.user) {
      main.replaceChildren(signInForm(me, {
        title: t().title, intro: t().intro, extra: [h("p.note", {}, t().how), h("p.note", {}, t().privacy)],
      }, () => SSC.refresh()));
      return;
    }
    let s = null;
    try {
      s = await me.api("GET", "/api/ssc/operator/status");
    } catch (error) {
      if (error.code === "session") return SSC.refresh();
      main.replaceChildren(h("h1", {}, t().title), h("p.error", { role: "alert" }, SSC.explain(error)),
        h("button.small", { type: "button", onclick: () => SSC.refresh() }, t().retry));
      return;
    }
    main.replaceChildren(
      h("div.who", {}, h("h1", {}, t().title), h("div.row", {},
        h("button.small.secondary", { type: "button", onclick: () => SSC.refresh() }, t().reload),
        h("button.small.secondary", { type: "button", onclick: () => { me.signOut(); SSC.refresh(); } }, t().signOut))),
      h("p.note", {}, t().privacy),
      h("section", {}, h("h2", {}, t().overview), facts([
        [t().version, s.version], [t().address, s.address], s.started && [t().since, date(s.started, true)], [t().counts, t().countsText(s.counts)],
      ])),
      check(), backups(s.backups), disk(s.disk), own(s.privateLibraries), guests(s.guestSets), mail(s.mail), errors(s.errors));
  }

  /// EventSource sends no version header and needs none; PocketBase answers
  /// PB_CONNECT at once when nothing holds the line back.
  function realtimeCheck() {
    return new Promise((resolve) => {
      const line = new EventSource("/api/realtime");
      const end = (ok) => { clearTimeout(timer); line.close(); resolve(ok); };
      const timer = setTimeout(() => end(false), 8000);
      line.addEventListener("PB_CONNECT", () => end(true));
    });
  }

  function check() {
    const list = h("ul.checks", { role: "status" });
    return h("section", {}, h("h2", {}, t().check), h("p", {}, t().checkText),
      action(t().startCheck, async () => {
        const [{ checks }, live] = await Promise.all([post("diagnose"), realtimeCheck()]);
        const all = checks.filter((c) => !(c.id === "realtime" && c.level === "hint"));
        all.push({ title: t().realtime, level: live ? "ok" : "error", text: live ? t().realtimeOk : t().realtimeBad, fix: live ? "" : t().realtimeFix });
        const order = ["error", "warn", "hint", "ok"];
        all.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
        list.replaceChildren(...all.map((c) => h("li", {}, h("div.who", {}, h("strong", {}, c.title), badge(c.level)),
          h("p", {}, c.text), c.fix && h("p.message", {}, c.fix))));
      }), list);
  }

  function backups(b) {
    const right = (text) => ({ text, number: true });
    const c = b.copy;
    let copy = [badge("warn", t().copyNone)];
    if (b.targetError) copy = [badge("error"), " ", b.targetError];
    else if (b.targets.length) {
      const state = !c || c.pending ? badge("warn", t().copyWaits) : c.ok ? badge("ok", t().copyOk(date(c.at, true))) : badge("error", t().copyBad);
      copy = [state, " ", b.targets.join(", "), b.encrypted ? `, ${t().encrypted}` : ""];
      if (c && c.ok === false && !c.pending) copy.push(h("p.error", {}, c.targets.filter((x) => !x.ok).map((x) => x.error).join("; ")));
    }
    const trial = b.trial
      ? [badge(b.trial.ok ? "ok" : "error"), " ", date(b.trial.at, true), b.trial.ok ? "" : h("p.error", {}, b.trial.error)]
      : [badge("hint", t().trialNone)];
    const result = h("p", { role: "status" });
    const late = b.list.length && Date.now() - b.list[0].at > 2 * 86400000;
    return h("section", {}, h("h2", {}, t().backups), facts([
      [t().last, b.list.length ? [badge(late ? "warn" : "ok", date(b.list[0].at, true)), ` ${size(b.list[0].size)}`] : badge("warn", t().none)],
      [t().schedule, b.cron ? t().keep(b.cron, b.keep) : badge("warn", t().scheduleOff)], [t().copy, copy], [t().trial, trial],
    ]),
      h("div.row", {},
        action(t().backupNow, async () => { await post("backup"); await SSC.refresh(); }),
        action(t().tryNow, async () => {
          const r = await post("trial-restore");
          result.className = r.ok ? "message" : "error";
          result.textContent = r.ok ? t().trialOk(r) : r.error;
        }, "secondary")), result,
      b.list.length > 0 && h("details", {}, h("summary", {}, t().all(b.list.length)),
        table(t().backups, [t().cName, t().cWhen, right(t().cSize)], b.list.map((x) => [x.name, date(x.at, true), size(x.size)]))));
  }

  function disk(d) {
    return h("section", {}, h("h2", {}, t().disk), facts([
      [t().free, d.free === null ? t().unknown : size(d.free)], [t().database, size(d.database)], [t().files, size(d.files)], [t().backups, size(d.backups)],
    ]));
  }

  function own(o) {
    if (!o) return null;
    const mode = h("select", { id: "own-mode" }, ["off", "on", "organizations"].map((m) => h("option", { value: m }, t().ownModes[m])));
    mode.value = o.mode;
    const limit = h("input", { id: "own-limit", type: "number", min: "1", max: "1048576", step: "1", value: String(o.limitMb) });
    return h("section", {}, h("h2", {}, t().own), h("p.note", {}, t().ownText),
      h("label", { for: "own-mode" }, t().ownWho), mode, h("p.note", {}, t().ownOrgs),
      h("label", { for: "own-limit" }, t().ownLimit), limit,
      h("div.row", {}, action(t().ownSave, async () => {
        await post("private-libraries", { mode: mode.value, limit_mb: Number(limit.value) });
        await SSC.refresh();
      })),
      facts([[t().ownCount, t().ownCountText(o)], o.ending > 0 && [t().ownEnding, [badge("warn", String(o.ending)), h("p", {}, t().ownEndingText)]]]),
      o.ending > 0 && h("div.row", {}, action(t().ownDelete, async () => {
        if (!confirm(t().ownAsk(o.ending))) return;
        if ((prompt(t().ownType(t().ownWord)) || "").trim().toUpperCase() !== t().ownWord) return;
        await post("private-libraries", { delete_now: true, confirm: "delete" });
        await SSC.refresh();
      }, "danger")));
  }

  function guests(g) {
    if (!g) return null;
    const mode = h("select", { id: "guests-mode" }, ["off", "on", "organizations"].map((m) => h("option", { value: m }, t().guestsModes[m])));
    mode.value = g.mode;
    return h("section", {}, h("h2", {}, t().guests), h("p.note", {}, t().guestsText),
      h("label", { for: "guests-mode" }, t().guestsWho), mode, h("p.note", {}, t().guestsOrgs),
      h("div.row", {}, action(t().ownSave, async () => {
        await post("guest-sets", { mode: mode.value });
        await SSC.refresh();
      })),
      facts([[t().guestsCount, String(g.count)]]));
  }

  function mail(m) {
    if (!m.enabled) return h("section", {}, h("h2", {}, t().mail), h("p", {}, badge("warn"), " ", t().mailOff));
    const result = h("p", { role: "status" });
    return h("section", {}, h("h2", {}, t().mail), facts([
      [t().mailSent, m.sentAt ? date(m.sentAt, true) : "–"],
      m.error && [t().mailFailed, [badge("error"), " ", date(m.failedAt, true), h("p.error", {}, m.error)]],
      m.waiting > 0 && [t().mailWaiting, String(m.waiting)],
    ]), action(t().mailTest, async () => {
      const r = await post("test-mail");
      result.className = r.ok ? "message" : "error";
      result.textContent = r.ok ? t().mailTestOk(me.user.email) : r.error;
    }), result);
  }

  function errors(list) {
    return h("section", {}, h("h2", {}, t().errorsTitle), h("p.note", {}, t().errorsText),
      list.length === 0 ? h("p", {}, badge("ok", t().noErrors))
        : table(t().errorsTitle, [t().cWhen, t().cWhat, t().cWhy, { text: t().cCount, number: true }], list.map((x) => [date(x.at, true), x.what, x.why, x.count])));
  }

  SSC.start(TEXTS, draw);
})();
