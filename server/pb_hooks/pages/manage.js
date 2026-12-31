"use strict";
// The parts of /operator about organizations, accounts and rules. The rest of
// the page is in operator.js.
const MANAGE = (() => {
  const { h, t, field, action, table, date, size, copyButton } = SSC;

  const TEXTS = {
    de: {
      orgs: "Organisationen", accounts: "Konten", rules: "Regeln",
      orgsText: "Eine Organisation ist ein Verein, eine Schule oder einfach eine Band. Darin gibt es Gruppen mit ihren Songs und Setlisten.",
      orgsNone: "Es gibt noch keine Organisation.",
      cGroups: "Gruppen", cPeople: "Personen", cAdmins: "Admins", cSpace: "Speicher", cState: "Stand", cName: "Name", cRole: "Rolle", cAction: "Aktion", cEmail: "E-Mail", cSince: "Seit", cOrgs: "Organisationen", cKind: "Art",
      noAdmin: "kein Admin", ofLimit: (used, limit) => (limit ? `${used} von ${limit}` : used),
      closedTitle: (n) => `Geschlossen (${n})`, closedText: (days) => `Geschlossene Organisationen lassen sich ${days} Tage lang zurückholen, danach löscht sie die Zentrale endgültig.`,
      until: (d) => `bis ${d}`, openLinks: "Offene Einladungen für neue Organisationen", linkFor: (d) => `gültig bis ${d}`,
      newOrg: "Neue Organisation", newName: "Name der Organisation", newNameHint: "Zum Beispiel „Musikschule Neustadt“.",
      newAdmin: "Wer verwaltet sie?", newLink: "Einladungslink erstellen: Wer ihn öffnet, wird Admin", newAccount: "Jemand mit Konto auf dieser Zentrale",
      newEmail: "E-Mail des Kontos", create: "Anlegen", made: (n) => `Schicke diesen Link an die Person, die „${n}“ verwalten soll. Er geht einmal und gilt 7 Tage. Wer noch kein Konto hat, legt dabei eines an.`,
      showLink: "Link zeigen", takeBack: "Zurückziehen", open: "Öffnen", back: "Alle Organisationen",
      settings: "Name und Speicher", limit: "Speichergrenze in MB", limitHint: (d) => `Leer lassen für die Vorgabe der Zentrale${d ? ` (${d})` : ""}.`, save: "Speichern", saved: "Gespeichert.",
      groupsTitle: "Gruppen", groupsText: "Gruppen legt ein Admin der Organisation in der App an.", noGroups: "Noch keine Gruppe.",
      peopleTitle: "Personen und Rollen", peopleText: "Admins verwalten alles in der Organisation. Bibliothekare pflegen alle Songs. Eine Organisation behält immer mindestens einen Admin.",
      roles: { admin: "Admin", librarian: "Bibliothekar", member: "Mitglied" }, groupRoles: { admin: "Leitung", planner: "Planung", member: "Mitglied" },
      kinds: { band: "Band", choir: "Chor", orchestra: "Orchester", club: "Verein", school: "Schule", other: "Andere" },
      remove: "Entfernen", removeAsk: (p, o) => `${p} aus „${o}“ entfernen? Damit verlässt die Person auch alle Gruppen darin. Ihr Konto bleibt.`,
      add: "Person hinzufügen", addText: "Nur Personen, die auf dieser Zentrale schon ein Konto haben. Alle anderen lädt ein Admin in der App ein.", addButton: "Hinzufügen",
      rulesTitle: "Regeln dieser Organisation", rulesUp: "Diese Schalter gelten nur, wo unter „Regeln“ die Organisationen entscheiden. Admins können sie auch in der App ändern.",
      decided: (x) => `Von der Zentrale festgelegt: ${x}`, yes: "erlaubt", no: "nicht erlaubt",
      copies: "Songs in die eigene Bibliothek kopieren", copiesModes: { "": "Jede Gruppe entscheidet", yes: "Überall erlaubt", no: "Nirgends erlaubt" },
      privateAllow: "Private Bibliotheken erlauben", guestsAllow: "„Gemeinsam singen“ für Gäste erlauben",
      end: "Schließen und löschen", close: "Organisation schließen", closeText: (days) => `Alle Gruppen, Songs und Setlisten verschwinden bei allen Mitgliedern. Die Konten bleiben. ${days} Tage lang kannst du alles zurückholen.`,
      closeAsk: (n) => `„${n}“ schließen? Alle Mitglieder verlieren sofort den Zugang zu ihren Gruppen und Songs.`,
      isClosed: (d) => `Geschlossen. Wird am ${d} endgültig gelöscht.`, restore: "Zurückholen", purge: "Sofort endgültig löschen",
      purgeAsk: (n) => `Das lässt sich nicht rückgängig machen; nur ältere Sicherungen enthalten die Daten noch. Zur Bestätigung den Namen eingeben:\n${n}`,
      search: "Name oder E-Mail", find: "Suchen", found: (n) => (n === 1 ? "1 Konto" : `${n} Konten`), noOrg: "in keiner Organisation", unverified: "nicht bestätigt",
      more: "Weitere zeigen", password: "Link für neues Passwort", passwordReady: (p, m) => `Mit diesem Link setzt ${p} ein neues Passwort. Er gilt ${m} Minuten. Gib ihn nur dieser Person.`,
      accountsText: "Alle Konten dieser Zentrale. Ob jemand eine private Bibliothek hat, steht hier bewusst nicht.",
      copiesTitle: "Songs in die eigene Bibliothek kopieren", copiesText: "Dürfen Mitglieder Songs ihrer Gruppen für sich kopieren und beim Verlassen behalten? Die App hält sich daran. Technisch verhindern lässt sich eine Kopie nicht: Wer einen Song sieht, kann ihn auch ausgeben.",
      copiesWho: "Wer entscheidet?", copiesOp: { organizations: "Organisationen und Gruppen entscheiden", on: "Überall erlaubt", off: "Nirgends erlaubt, auch nicht für Leitungen" },
      copiesHint: "Entscheiden die Organisationen nichts, gilt die Einstellung jeder Gruppe. Dort darf die Leitung immer, Mitglieder in Bands ja, sonst nein.",
      signUp: "Neue Konten und Organisationen", signUpModes: { invite_only: "Konten gibt es nur mit Einladung, Organisationen legst nur du an.", open: "Jede Person kann sich ein Konto und eine Organisation anlegen." },
      signUpHow: "Das steht in der Konfiguration der Zentrale: SSC_REGISTRATION=invite_only oder open, danach neu starten.",
      errors: {
        validation_required: "Gib einen Namen ein.", validation_max_text_constraint: "Der Name ist zu lang.", no_account: "Zu dieser Adresse gibt es hier kein Konto.", last_admin: "Das ist der letzte Admin. Mache zuerst jemand anderen zum Admin.",
        invalid_limit: "Trage eine ganze Zahl ab 1 ein oder lasse das Feld leer.", confirm_missing: "Der Name stimmt nicht überein. Es wurde nichts gelöscht.", not_stored: "Dieser Link lässt sich nicht mehr zeigen. Erstelle einen neuen.",
        closed: "Diese Organisation ist geschlossen.",
      },
    },
    en: {
      orgs: "Organizations", accounts: "Accounts", rules: "Rules",
      orgsText: "An organization is a club, a school or just a band. In it are groups with their songs and sets.",
      orgsNone: "There is no organization yet.",
      cGroups: "Groups", cPeople: "People", cAdmins: "Admins", cSpace: "Space", cState: "State", cName: "Name", cRole: "Role", cAction: "Action", cEmail: "Email", cSince: "Since", cOrgs: "Organizations", cKind: "Kind",
      noAdmin: "no admin", ofLimit: (used, limit) => (limit ? `${used} of ${limit}` : used),
      closedTitle: (n) => `Closed (${n})`, closedText: (days) => `Closed organizations can be restored for ${days} days, then the server deletes them for good.`,
      until: (d) => `until ${d}`, openLinks: "Open invitations for new organizations", linkFor: (d) => `valid until ${d}`,
      newOrg: "New organization", newName: "Name of the organization", newNameHint: "For example “Newtown Music School”.",
      newAdmin: "Who runs it?", newLink: "Make an invitation link: whoever opens it becomes the admin", newAccount: "Somebody with an account on this server",
      newEmail: "Email of the account", create: "Create", made: (n) => `Send this link to the person who is to run “${n}”. It works once and for 7 days. People without an account make one on the way.`,
      showLink: "Show link", takeBack: "Take back", open: "Open", back: "All organizations",
      settings: "Name and space", limit: "Space limit in MB", limitHint: (d) => `Leave empty for what the server gives everybody${d ? ` (${d})` : ""}.`, save: "Save", saved: "Saved.",
      groupsTitle: "Groups", groupsText: "An admin of the organization makes groups in the app.", noGroups: "No group yet.",
      peopleTitle: "People and roles", peopleText: "Admins run everything in the organization. Librarians look after all songs. An organization always keeps at least one admin.",
      roles: { admin: "Admin", librarian: "Librarian", member: "Member" }, groupRoles: { admin: "leader", planner: "planner", member: "member" },
      kinds: { band: "Band", choir: "Choir", orchestra: "Orchestra", club: "Club", school: "School", other: "Other" },
      remove: "Remove", removeAsk: (p, o) => `Remove ${p} from “${o}”? They also leave all groups in it. Their account stays.`,
      add: "Add a person", addText: "Only people who already have an account on this server. An admin invites everybody else in the app.", addButton: "Add",
      rulesTitle: "Rules of this organization", rulesUp: "These switches only count where “Rules” leaves it to the organizations. Admins can change them in the app, too.",
      decided: (x) => `Set by the server: ${x}`, yes: "allowed", no: "not allowed",
      copies: "Copying songs into one's own library", copiesModes: { "": "Each group decides", yes: "Allowed everywhere", no: "Allowed nowhere" },
      privateAllow: "Allow private libraries", guestsAllow: "Allow “Sing together” for guests",
      end: "Close and delete", close: "Close organization", closeText: (days) => `All groups, songs and sets disappear for all members. The accounts stay. You can bring everything back for ${days} days.`,
      closeAsk: (n) => `Close “${n}”? All members lose access to their groups and songs at once.`,
      isClosed: (d) => `Closed. Will be deleted for good on ${d}.`, restore: "Restore", purge: "Delete for good now",
      purgeAsk: (n) => `This cannot be undone; only older backups still contain the data. Type the name to confirm:\n${n}`,
      search: "Name or email", find: "Search", found: (n) => (n === 1 ? "1 account" : `${n} accounts`), noOrg: "in no organization", unverified: "not confirmed",
      more: "Show more", password: "Link for a new password", passwordReady: (p, m) => `With this link ${p} sets a new password. It is valid for ${m} minutes. Give it only to this person.`,
      accountsText: "All accounts of this server. Whether somebody has a private library is left out on purpose.",
      copiesTitle: "Copying songs into one's own library", copiesText: "May members copy songs of their groups for themselves and keep them when they leave? The app sticks to this. It cannot be prevented technically: whoever sees a song can also export it.",
      copiesWho: "Who decides?", copiesOp: { organizations: "Organizations and groups decide", on: "Allowed everywhere", off: "Allowed nowhere, not even for leaders" },
      copiesHint: "Where an organization decides nothing, the setting of each group counts. There leaders always may, members in bands, too, elsewhere not.",
      signUp: "New accounts and organizations", signUpModes: { invite_only: "Accounts need an invitation, and only you make organizations.", open: "Everybody can make an account and an organization." },
      signUpHow: "This is in the configuration of the server: SSC_REGISTRATION=invite_only or open, then restart it.",
      errors: {
        validation_required: "Enter a name.", validation_max_text_constraint: "The name is too long.", no_account: "There is no account with this address here.", last_admin: "This is the last admin. Make somebody else an admin first.",
        invalid_limit: "Enter a whole number from 1, or leave the field empty.", confirm_missing: "The name does not match. Nothing was deleted.", not_stored: "This link cannot be shown any more. Make a new one.",
        closed: "This organization is closed.",
      },
    },
  };

  function views({ me, post, badge, facts, go }) {
    const get = (path) => me.api("GET", `/api/ssc/operator/${path}`);
    const right = (text) => ({ text, number: true });
    const purgeDay = (at, days) => date(new Date(at.replace(" ", "T")).getTime() + days * 86400000);
    const choice = (id, options, value) => {
      const select = h("select", { id }, Object.entries(options).map(([v, text]) => h("option", { value: v }, text)));
      select.value = value;
      return select;
    };
    const secret = (text, url) => [h("p", {}, text), h("p.secret", {}, url), h("div.row", {}, copyButton(url))];
    const show = (box, ...nodes) => { box.replaceChildren(...nodes.flat()); box.scrollIntoView({ block: "nearest" }); };

    async function organizations(main) {
      const data = await get("organizations");
      const open = data.organizations.filter((o) => !o.deletedAt);
      const closed = data.organizations.filter((o) => o.deletedAt);
      const name = (o) => h("a", { href: `#organizations/${o.id}` }, o.name);
      const shown = h("div", { role: "status" });
      main.append(
        h("section", {}, h("h2", {}, t().orgs), h("p.note", {}, t().orgsText),
          open.length === 0 ? h("p", {}, t().orgsNone)
            : table(t().orgs, [t().cName, right(t().cGroups), right(t().cPeople), t().cAdmins, right(t().cSpace)], open.map((o) => [
              name(o), o.groups, o.people,
              o.admins.length ? o.admins.map((a) => a.name || a.email).join(", ") : badge("warn", t().noAdmin),
              t().ofLimit(size(o.usedBytes), o.limitBytes ? size(o.limitBytes) : ""),
            ]))),
        create(shown));
      if (data.invitations.length) {
        main.append(h("section", {}, h("h2", {}, t().openLinks), table(t().openLinks, [t().cName, t().cState, t().cAction], data.invitations.map((i) => [
          i.name, t().linkFor(date(i.expires)), h("div.row", {},
            action(t().showLink, async () => show(shown, secret(t().made(i.name), (await post("organization-invitation", { id: i.id })).url)), "secondary"),
            action(t().takeBack, async () => { await post("organization-invitation", { id: i.id, revoke: true }); await SSC.refresh(); }, "danger")),
        ]))));
      }
      if (closed.length) {
        main.append(h("section", {}, h("h2", {}, t().closedTitle(closed.length)), h("p.note", {}, t().closedText(data.retentionDays)),
          table(t().closedTitle(closed.length), [t().cName, t().cState, t().cAction], closed.map((o) => [
            name(o), t().until(purgeDay(o.deletedAt, data.retentionDays)),
            action(t().restore, async () => { await post("organization-restore", { id: o.id }); await SSC.refresh(); }, "secondary"),
          ]))));
      }
    }

    function create(shown) {
      const name = field(t().newName, { maxlength: 200, id: "new-org" }, t().newNameHint);
      const email = field(t().newEmail, { type: "email", autocomplete: "off", id: "new-admin" });
      email.node.hidden = true;
      const pick = (value, text, checked) => {
        const input = h("input", { type: "radio", name: "admin", value });
        input.checked = checked;
        input.addEventListener("change", () => { email.node.hidden = value !== "account"; });
        return { input, node: h("label", {}, input, text) };
      };
      const [link, account] = [pick("link", t().newLink, true), pick("account", t().newAccount, false)];
      return h("section", {}, h("h2", {}, t().newOrg), name.node,
        h("fieldset.choices", {}, h("legend", {}, t().newAdmin), link.node, account.node), email.node,
        h("div.row", {}, action(t().create, async () => {
          if (account.input.checked && !email.input.value.trim()) return email.input.focus();
          const text = name.input.value.trim();
          const made = await post("organization-create", { name: text, email: account.input.checked ? email.input.value : "" });
          if (made.id) return go(`organizations/${made.id}`);
          await SSC.refresh();
          // Drawn again meanwhile: below the new form.
          const box = document.getElementById("made");
          show(box, secret(t().made(text), made.invitation.url));
        })), h("div", { id: "made" }), shown);
    }

    async function organization(main, id) {
      const [o, all] = await Promise.all([get(`organizations/${id}`), get("organizations")]);
      const again = () => SSC.refresh();
      main.append(h("p", {}, h("a", { href: "#organizations" }, `← ${t().back}`)), h("h2.title", {}, o.name));
      if (o.deletedAt) {
        main.append(h("section", {}, h("p.message", {}, t().isClosed(purgeDay(o.deletedAt, all.retentionDays))), h("div.row", {},
          action(t().restore, async () => { await post("organization-restore", { id }); await again(); }),
          action(t().purge, async () => {
            const typed = prompt(t().purgeAsk(o.name));
            if (typed === null) return;
            await post("organization-purge", { id, confirm: typed });
            go("organizations");
          }, "danger"))));
        return;
      }
      const name = field(t().newName, { maxlength: 200, value: o.name, id: "org-name" });
      const common = o.limitMb ? "" : o.limitBytes ? size(o.limitBytes) : "";
      const limit = field(t().limit, { type: "number", min: "1", max: "1048576", step: "1", value: o.limitMb ? String(o.limitMb) : "", id: "org-limit" },
        t().limitHint(common));
      main.append(
        h("section", {}, h("h2", {}, t().settings),
          facts([[t().cSpace, t().ofLimit(size(o.usedBytes), o.limitBytes ? size(o.limitBytes) : "")], [t().cSince, date(o.created)]]),
          name.node, limit.node, h("div.row", {}, action(t().save, async () => {
            await post("organization-save", { id, name: name.input.value, limit_mb: limit.input.value });
            await again();
          }))),
        people(o, id, again),
        h("section", {}, h("h2", {}, t().groupsTitle), h("p.note", {}, t().groupsText), o.groupList.length === 0 ? h("p", {}, t().noGroups)
          : table(t().groupsTitle, [t().cName, t().cKind, right(t().cPeople)], o.groupList.map((g) => [g.name, t().kinds[g.kind] || t().kinds.other, g.people]))),
        ownRules(o, id, all.rules, again),
        h("section", {}, h("h2", {}, t().end), h("p", {}, t().closeText(all.retentionDays)), h("div.row", {}, action(t().close, async () => {
          if (!confirm(t().closeAsk(o.name))) return;
          await post("organization-close", { id });
          await again();
        }, "danger"))));
    }

    function people(o, id, again) {
      const email = field(t().newEmail, { type: "email", autocomplete: "off", id: "add-email" });
      const role = choice("add-role", t().roles, "member");
      const row = (p) => {
        const select = choice(`role-${p.id}`, t().roles, p.role);
        select.setAttribute("aria-label", `${t().cRole}: ${p.name || p.email}`);
        const problem = h("span.error", { role: "alert", hidden: true });
        select.addEventListener("change", async () => {
          select.disabled = true;
          problem.hidden = true;
          try {
            await post("organization-role", { id, user: p.id, role: select.value });
            await again();
          } catch (error) {
            select.value = p.role;
            problem.textContent = SSC.explain(error);
            problem.hidden = false;
          }
          select.disabled = false;
        });
        return [
          h("span", {}, p.name || p.email, h("br"), h("span.note", {}, p.email)),
          h("div.row", {}, select, problem),
          p.groups.map((g) => `${g.name} (${t().groupRoles[g.role] || g.role})`).join(", "),
          action(t().remove, async () => {
            if (!confirm(t().removeAsk(p.name || p.email, o.name))) return;
            await post("organization-role", { id, user: p.id, role: "remove" });
            await again();
          }, "danger"),
        ];
      };
      return h("section", {}, h("h2", {}, t().peopleTitle), h("p.note", {}, t().peopleText),
        o.peopleList.length > 0 && table(t().peopleTitle, [t().cName, t().cRole, t().cGroups, t().cAction], o.peopleList.map(row)),
        h("details", {}, h("summary", {}, t().add), h("p.note", {}, t().addText), email.node,
          h("label", { for: "add-role" }, t().cRole), role,
          h("div.row", {}, action(t().addButton, async () => {
            if (!email.input.value.trim()) return email.input.focus();
            await post("organization-role", { id, email: email.input.value, role: role.value });
            await again();
          }))));
    }

    function ownRules(o, id, rules, again) {
      const set = (mode) => (mode === "organizations" ? "" : t().decided(mode === "on" ? t().yes : t().no));
      const save = h("div.row", {});
      const copies = choice("org-copies", t().copiesModes, o.copies);
      copies.disabled = rules.copies !== "organizations";
      const toggle = (label, value, mode, key) => {
        const input = h("input", { type: "checkbox", id: `org-${key}` });
        input.checked = mode === "organizations" ? value : mode === "on";
        input.disabled = mode !== "organizations";
        return { input, node: [h("label", {}, input, label), set(mode) && h("p.note", {}, set(mode))] };
      };
      const own = toggle(t().privateAllow, o.privateLibraries, rules.privateLibraries, "private");
      const guests = toggle(t().guestsAllow, o.guestSets, rules.guestSets, "guests");
      save.append(action(t().save, async () => {
        await post("organization-save", {
          id,
          ...(copies.disabled ? {} : { copies: copies.value }),
          ...(own.input.disabled ? {} : { private_libraries: own.input.checked }),
          ...(guests.input.disabled ? {} : { guest_sets: guests.input.checked }),
        });
        await again();
      }));
      const all = copies.disabled && own.input.disabled && guests.input.disabled;
      return h("section", {}, h("h2", {}, t().rulesTitle), h("p.note", {}, t().rulesUp),
        h("label", { for: "org-copies" }, t().copies), copies, set(rules.copies) && h("p.note", {}, set(rules.copies)),
        h("div.choices", {}, own.node, guests.node), !all && save);
    }

    async function accounts(main) {
      const search = field(t().search, { type: "search", autocomplete: "off", id: "search" });
      const status = h("p.note", { role: "status" });
      const list = h("div", {});
      const more = h("div.row", {});
      const shown = h("div", { role: "status" });
      let rows = [];
      let page = 0;
      const load = async (fresh) => {
        if (fresh) { rows = []; page = 0; shown.replaceChildren(); }
        page++;
        const r = await get(`accounts?${new URLSearchParams({ search: search.input.value, page })}`);
        rows.push(...r.accounts);
        status.textContent = t().found(r.total);
        list.replaceChildren(rows.length === 0 ? "" : table(t().accounts, [t().cName, t().cOrgs, t().cSince, t().cAction], rows.map((a) => [
          h("span", {}, a.name || a.email, h("br"), h("span.note", {}, a.email)),
          a.organizations.length === 0 ? h("span.note", {}, t().noOrg)
            : h("span", {}, a.organizations.map((o, i) => [i > 0 && h("br"), h("a", { href: `#organizations/${o.id}` }, o.name), ` (${t().roles[o.role]})`]).flat()),
          date(a.created),
          action(t().password, async () => {
            const r = await post("password-link", { id: a.id });
            show(shown, secret(t().passwordReady(a.name || a.email, r.minutes), r.url));
          }, "secondary"),
        ])));
        more.replaceChildren(rows.length < r.total ? action(t().more, () => load(false), "secondary") : "");
      };
      const form = h("form", { novalidate: true }, search.node, h("div.row", {}, h("button.small", { type: "submit" }, t().find)));
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        try { await load(true); } catch (error) { status.textContent = SSC.explain(error); }
      });
      main.append(h("section", {}, h("h2", {}, t().accounts), h("p.note", {}, t().accountsText), form, status, shown, list, more));
      await load(true);
    }

    function copies(c) {
      const mode = choice("copies-mode", t().copiesOp, c.mode);
      return h("section", {}, h("h2", {}, t().copiesTitle), h("p.note", {}, t().copiesText),
        h("label", { for: "copies-mode" }, t().copiesWho), mode, h("p.note", {}, t().copiesHint),
        h("div.row", {}, action(t().save, async () => { await post("copies", { mode: mode.value }); await SSC.refresh(); })));
    }

    function signUp(mode) {
      return h("section", {}, h("h2", {}, t().signUp), h("p", {}, t().signUpModes[mode] || mode), h("p.note", {}, t().signUpHow));
    }

    return { organizations, organization, accounts, copies, signUp };
  }

  return { TEXTS, views };
})();
