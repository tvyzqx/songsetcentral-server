"use strict";
// The parts of /operator about the operator's own legal texts and about
// reported content. The server side is in lib/legal.js and
// lib/content_reports.js, the templates are in legal_templates.js.
const LEGAL = (() => {
  const { h, t, action, date, table } = SSC;
  const KINDS = ["imprint", "privacy", "terms"];

  const TEXTS = {
    de: {
      legal: "Rechtliches",
      legalText: "Wer eine Zentrale betreibt, ist für sie verantwortlich. Hinterlege hier deine eigenen Angaben. Die App lädt sie von deiner Zentrale und kennzeichnet sie als Angaben des Betreibers, nicht der App. Sie stehen auch im Browser unter jeder Seite der Zentrale.",
      legalNotes: "Hinweise für Betreiber lesen", legalNotesUrl: "https://github.com/tvyzqx/songsetcentral-server/blob/main/docs/anleitung/rechtliches.de.md",
      legalTemplate: "Die Vorlagen sind keine Rechtsberatung und von keiner Fachperson geprüft. Sie sind für private, kostenlose Zentralen in Deutschland geschrieben, mit eigenen Liedern, gemeinfreien Werken und freien Lizenzen. Versprich nur, was du einhältst.",
      kinds2: { imprint: "Impressum", privacy: "Datenschutz", terms: "Nutzungsbedingungen" },
      kindHints: {
        imprint: "Wer du bist und wie man dich erreicht. Auch wer Rechte an einem Lied hat, muss dich finden.",
        privacy: "Welche Daten die Zentrale speichert, wofür und wie lange.",
        terms: "Was andere hier speichern dürfen und was nicht. Wer ein Konto anlegt, stimmt zu: über den Link in der E-Mail, ohne eingetragenes Postfach in der App. Änderst du den Text, bittet die App alle um eine neue Zustimmung.",
      },
      legalDe: "Text auf Deutsch", legalEn: "Text auf Englisch (freiwillig)", legalFormat: "„# “ am Zeilenanfang macht eine Überschrift, „- “ einen Listenpunkt.",
      legalInsert: "Vorlage einsetzen", legalReplace: "Den vorhandenen Text durch die Vorlage ersetzen?", legalSave: "Speichern und veröffentlichen",
      legalMissing: "fehlt", legalThere: (d) => `veröffentlicht, Stand ${d}`, legalLinked: "Adresse aus der Konfiguration", legalView: "Ansehen", legalEdit: "Text ändern", legalWrite: "Text schreiben",
      legalLinkedHint: "Schreibst du hier einen Text, ersetzt er diese Adresse.",
      legalTodo: (list) => `Es fehlt: ${list.join(", ")}. Hinterlege das, bevor andere mitmachen.`,
      agreed: "Zustimmungen", agreedText: "Wer den Nutzungsbedingungen zugestimmt hat, wann, wie und in welchem Wortlaut. Löscht jemand das Konto, verschwindet auch dieser Nachweis.",
      agreedNow: "Aktuelle Fassung", agreedCount: (a, b) => `${a} von ${b} Konten haben zugestimmt`, agreedNone: "Noch niemand.", agreedFind: "Name oder E-Mail", agreedSearch: "Suchen",
      agreedHead: ["Name", "Fassung", "Wann", "Wie"], agreedWays: { app: "in der App", email: "über den Link in der E-Mail" }, agreedMore: (n, all) => `Die neuesten ${n} von ${all}. Suche nach einem Namen, um andere zu finden.`,
      agreedWordings: "Wortlaut der Fassungen", agreedWording: (v) => `Fassung ${v.version}, zuerst zugestimmt am ${date(v.created)}, Personen: ${v.people}${v.current ? " (aktuell)" : ""}`,
      agreedUrl: "Der Text stand unter dieser Adresse; seinen Wortlaut kennt die Zentrale nicht:",
      reports: "Meldungen", reportsText: "Was Mitglieder gemeldet haben. Sieh es dir bald an, sperre im Zweifel zuerst und kläre dann.",
      reportsHow: "Sperren nimmt den Inhalt von allen Geräten, sobald sie sich verbinden, und legt ihn in den Papierkorb der Gruppe; zurückholen kannst dann nur du. Nach 30 Tagen wird er endgültig gelöscht, danach geht Zurückholen nicht mehr. Meldet dir jemand per E-Mail etwas, lösche es in der Organisation oder bitte deren Admins darum.",
      reportsNone: "Keine Meldungen.", reportsTodo: (n) => (n === 1 ? "Eine Meldung ist offen." : `${n} Meldungen sind offen.`),
      reportStates: { open: "offen", blocked: "gesperrt", restored: "wieder freigegeben", deleted: "gelöscht", closed: "erledigt" },
      reportReasons: { copyright: "Verletzt ein Urheberrecht", personal: "Zeigt oder nennt jemanden ohne Einverständnis", illegal: "Beleidigend oder verboten", other: "Etwas anderes" },
      reportKinds: { songs: "Song", posts: "Ansage", song_media: "Aufnahme oder Link" },
      reportWhere: "Wo", reportWhen: "Gemeldet", reportWho: "Von", reportWhy: "Grund", reportWhat: "Beschreibung", reportGone: "Konto gelöscht",
      reportContent: "Inhalt", reportContents: { there: "sichtbar", trash: "im Papierkorb", gone: "endgültig gelöscht" },
      reportNote: "Notiz zu deiner Entscheidung", reportDecided: "Entschieden",
      reportBlock: "Sperren", reportRestore: "Wieder freigeben", reportDelete: "Endgültig löschen", reportClose: "Erledigt, nichts zu tun",
      reportDeleteAsk: (x) => `„${x}“ mit allen Dateien endgültig löschen? Nur ältere Sicherungen enthalten es dann noch.`,
      errors: {
        placeholders: "Fülle zuerst alles in [eckigen Klammern] aus oder streiche es.", too_long: "Der Text ist zu lang.",
        gone: "Der Inhalt ist schon endgültig gelöscht.", finished: "Diese Meldung ist schon abgeschlossen.",
        still_blocked: "Gib den Inhalt zuerst wieder frei oder lösche ihn.", not_blocked: "Der Inhalt ist nicht gesperrt.",
      },
    },
    en: {
      legal: "Legal",
      legalText: "Whoever runs a server is responsible for it. Enter your own information here. The app loads it from your server and marks it as coming from the operator, not from the app. It is also linked below every page of the server in the browser.",
      legalNotes: "Read the notes for operators", legalNotesUrl: "https://github.com/tvyzqx/songsetcentral-server/blob/main/docs/anleitung/rechtliches.en.md",
      legalTemplate: "The templates are not legal advice and have not been reviewed by a lawyer. They are written for private, free servers in Germany with your own songs, works in the public domain and free licences. Elsewhere your own law applies. Only promise what you will do.",
      kinds2: { imprint: "Legal notice", privacy: "Privacy policy", terms: "Terms of use" },
      kindHints: {
        imprint: "Who you are and how to reach you. People with rights in a song have to find you, too.",
        privacy: "Which data the server stores, what for and for how long.",
        terms: "What others may store here and what not. Whoever creates an account agrees: through the link in the email, or in the app when there is no mailbox. When you change the text, the app asks everybody to agree again.",
      },
      legalDe: "Text in German", legalEn: "Text in English", legalFormat: "“# ” at the start of a line makes a heading, “- ” an entry of a list.",
      legalInsert: "Insert template", legalReplace: "Replace the text with the template?", legalSave: "Save and publish",
      legalMissing: "missing", legalThere: (d) => `published, as of ${d}`, legalLinked: "address from the configuration", legalView: "View", legalEdit: "Change text", legalWrite: "Write text",
      legalLinkedHint: "A text you write here replaces this address.",
      legalTodo: (list) => `Missing: ${list.join(", ")}. Add this before others join.`,
      agreed: "Agreements", agreedText: "Who agreed to the terms of use, when, how and to which wording. When somebody deletes the account, this proof goes with it.",
      agreedNow: "Current version", agreedCount: (a, b) => `${a} of ${b} accounts have agreed`, agreedNone: "Nobody yet.", agreedFind: "Name or email", agreedSearch: "Search",
      agreedHead: ["Name", "Version", "When", "How"], agreedWays: { app: "in the app", email: "through the link in the email" }, agreedMore: (n, all) => `The latest ${n} of ${all}. Search for a name to find others.`,
      agreedWordings: "Wording of the versions", agreedWording: (v) => `Version ${v.version}, first agreed to on ${date(v.created)}, people: ${v.people}${v.current ? " (current)" : ""}`,
      agreedUrl: "The text was at this address; the server does not know its wording:",
      reports: "Reports", reportsText: "What members have reported. Look at it soon, block first if in doubt, then clarify.",
      reportsHow: "Blocking takes the content off all devices as soon as they connect and puts it into the trash of the group; only you can bring it back then. After 30 days it is deleted for good and cannot be brought back. If somebody reports something by email, delete it in the organization or ask its admins to.",
      reportsNone: "No reports.", reportsTodo: (n) => (n === 1 ? "One report is open." : `${n} reports are open.`),
      reportStates: { open: "open", blocked: "blocked", restored: "restored", deleted: "deleted", closed: "closed" },
      reportReasons: { copyright: "Infringes copyright", personal: "Shows or names somebody without consent", illegal: "Abusive or illegal", other: "Something else" },
      reportKinds: { songs: "Song", posts: "Announcement", song_media: "Recording or link" },
      reportWhere: "Where", reportWhen: "Reported", reportWho: "By", reportWhy: "Reason", reportWhat: "Description", reportGone: "account deleted",
      reportContent: "Content", reportContents: { there: "visible", trash: "in the trash", gone: "deleted for good" },
      reportNote: "Note on your decision", reportDecided: "Decided",
      reportBlock: "Block", reportRestore: "Restore", reportDelete: "Delete for good", reportClose: "Closed, nothing to do",
      reportDeleteAsk: (x) => `Delete “${x}” with all its files for good? Only older backups will still contain it.`,
      errors: {
        placeholders: "First fill in or delete everything in [square brackets].", too_long: "The text is too long.",
        gone: "The content is already deleted for good.", finished: "This report is already finished.",
        still_blocked: "Restore or delete the content first.", not_blocked: "The content is not blocked.",
      },
    },
  };

  function views({ me, post, badge, facts }) {
    /// Who agreed to the terms, and to which wording.
    async function agreements(into) {
      const get = (search) => me.api("GET", `/api/ssc/operator/terms?${new URLSearchParams({ search })}`);
      const list = h("div", { role: "status" });
      const show = (r) => list.replaceChildren(...[
        r.people.length === 0 ? h("p", {}, t().agreedNone)
          : table(t().agreed, t().agreedHead, r.people.map((p) => [`${p.name}, ${p.email}`, p.version, date(p.created, true), t().agreedWays[p.way] || ""])),
        r.total > r.people.length && h("p.note", {}, t().agreedMore(r.people.length, r.total)),
      ].filter(Boolean));
      const all = await get("");
      show(all);
      const search = h("input", { id: "agreed-search", type: "search", maxlength: "100" });
      const run = async () => show(await get(search.value));
      search.addEventListener("keydown", (event) => { if (event.key === "Enter") button.querySelector("button").click(); });
      const button = action(t().agreedSearch, run, "secondary");
      into.append(h("section", {}, h("h2", {}, t().agreed), h("p.note", {}, t().agreedText),
        all.current && facts([[t().agreedNow, `${all.current}: ${t().agreedCount(all.agreed, all.accounts)}`]]),
        all.total > 0 && [h("label", { for: "agreed-search" }, t().agreedFind), search, h("div.row", {}, button)],
        list,
        all.versions.length > 0 && h("details", {}, h("summary", {}, t().agreedWordings), all.versions.map((v) =>
          h("details", {}, h("summary", {}, t().agreedWording(v)),
            v.url && h("p", {}, t().agreedUrl, " ", h("a", { href: v.url, target: "_blank", rel: "noopener" }, v.url)),
            Object.entries(v.texts).map(([lang, text]) => h("pre.wording", { lang }, text)))))));
    }

    async function legal(into, state) {
      into.append(h("h2.title", {}, t().legal), h("p", {}, t().legalText),
        h("p", {}, h("a", { href: t().legalNotesUrl, target: "_blank", rel: "noopener" }, t().legalNotes)),
        h("p.note", {}, t().legalTemplate));
      for (const kind of KINDS) {
        const now = state.documents[kind];
        const texts = (now && now.texts) || {};
        const areas = {};
        const area = (lang, label) => {
          const id = `legal-${kind}-${lang}`;
          areas[lang] = h("textarea", { id, rows: "10", lang });
          areas[lang].value = texts[lang] || "";
          return [h("div.who", {}, h("label", { for: id }, label), h("button.small.secondary", {
            type: "button",
            onclick: () => {
              if (areas[lang].value.trim() && !confirm(t().legalReplace)) return;
              areas[lang].value = LEGAL_TEMPLATES[kind][lang];
              areas[lang].focus();
            },
          }, t().legalInsert)), areas[lang]];
        };
        const level = !now ? badge("warn", t().legalMissing)
          : now.texts ? badge("ok", t().legalThere(date(now.updated))) : badge("ok", t().legalLinked);
        into.append(h("section", {},
          h("div.who", {}, h("h2", {}, t().kinds2[kind]), h("div.row", {}, level,
            now && h("a", { href: now.url, target: "_blank", rel: "noopener" }, t().legalView))),
          h("p.note", {}, t().kindHints[kind]), now && !now.texts && h("p.note", {}, t().legalLinkedHint),
          h("details", {}, h("summary", {}, now && now.texts ? t().legalEdit : t().legalWrite),
            area("de", t().legalDe), area("en", t().legalEn), h("p.note", {}, t().legalFormat),
            h("div.row", {}, action(t().legalSave, async () => {
              await post("legal", { kind, de: areas.de.value, en: areas.en.value });
              await SSC.refresh();
            })))));
      }
      await agreements(into);
    }

    async function reports(into) {
      const { reports: all } = await me.api("GET", "/api/ssc/operator/reports");
      into.append(h("h2.title", {}, t().reports), h("p", {}, t().reportsText), h("p.note", {}, t().reportsHow));
      if (all.length === 0) into.append(h("section", {}, h("p", {}, badge("ok", t().reportsNone))));
      for (const r of all) {
        const note = h("textarea", { id: `note-${r.id}`, rows: "2", maxlength: "2000" });
        note.value = r.note;
        const decide = (decision, label, style) => action(label, async () => {
          if (decision === "delete" && !confirm(t().reportDeleteAsk(r.title))) return;
          await post("report", { id: r.id, decision, note: note.value });
          await SSC.refresh();
        }, style);
        const running = r.status === "open" || r.status === "blocked";
        into.append(h("section", {},
          h("div.who", {}, h("h2", {}, `${t().reportKinds[r.collection]}: ${r.title}`),
            badge(r.status === "open" ? "error" : r.status === "blocked" ? "warn" : "ok", t().reportStates[r.status])),
          facts([
            [t().reportWhere, [r.organization, r.band].filter(Boolean).join(" · ")],
            [t().reportWhen, date(r.created, true)],
            [t().reportWho, r.reporter ? `${r.reporter.name}, ${r.reporter.email}` : t().reportGone],
            [t().reportWhy, t().reportReasons[r.reason]],
            [t().reportWhat, r.comment],
            [t().reportContent, t().reportContents[r.content]],
            r.decided && [t().reportDecided, date(r.decided, true)],
            !running && r.note && [t().reportNote, r.note],
          ]),
          running && [h("label", { for: note.id }, t().reportNote), note, h("div.row", {},
            r.status === "open" && r.content !== "gone" && decide("block", t().reportBlock),
            r.status === "blocked" && r.content !== "gone" && decide("restore", t().reportRestore),
            r.status === "open" && decide("close", t().reportClose, "secondary"),
            (r.content !== "gone" || r.status === "blocked") && decide("delete", t().reportDelete, "danger"))]));
      }
    }

    return { legal, reports };
  }

  return { TEXTS, views };
})();
