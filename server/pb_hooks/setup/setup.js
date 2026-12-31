"use strict";
(() => {
  const TEXTS = {
    de: {
      other_language: "English",
      imprint: "Impressum",
      privacy: "Datenschutz",
      terms: "Nutzungsbedingungen",
      title: "Deine Zentrale einrichten",
      intro: "Das dauert zwei Minuten. Danach kannst du die anderen einladen.",
      codeTitle: "1. Einmal-Code",
      code: "Code",
      codeHint: "Er steht im Fenster oder Protokoll, in dem du den Server gestartet hast. Damit kann niemand anderes deine Zentrale übernehmen.",
      orgTitle: "2. Eure Gemeinschaft",
      organization: "Name der Organisation",
      organizationHint: "Zum Beispiel der Verein, die Schule oder einfach der Name eurer Band.",
      group: "Erste Gruppe",
      groupHint: "Zum Beispiel „Kammerchor“. Weitere Gruppen legst du später in der App an.",
      kind: "Art der Gruppe",
      choir: "Chor", band: "Band", orchestra: "Orchester / Ensemble", club: "Verein", school: "Schule / Kurs", other: "Etwas anderes",
      accountTitle: "3. Dein Konto",
      firstName: "Vorname", lastName: "Nachname", email: "E-Mail", password: "Passwort",
      passwordHint: "Mindestens 8 Zeichen. Es gilt nur auf dieser Zentrale.",
      addressTitle: "4. Adresse der Zentrale",
      address: "Adresse",
      addressHint: "Damit beginnen alle Einladungslinks. Meistens stimmt sie schon.",
      privateTitle: "5. Private Bibliotheken",
      privateLabel: "Wer darf eigene Stücke über diese Zentrale abgleichen?",
      privateOff: "Niemand", privateOn: "Jede Person mit Konto", privateOrganizations: "Jede Organisation entscheidet für ihre Mitglieder",
      privateHint: "Eine private Bibliothek bringt die eigenen Stücke auf alle Geräte einer Person. Andere sehen sie nicht. Du kannst das später unter /operator ändern.",
      guestTitle: "6. Gemeinsam singen",
      guestLabel: "Wer darf eine Setliste für Gäste ohne Konto freigeben?",
      guestOn: "Alle, die Setlisten planen", guestOrganizations: "Jede Organisation entscheidet",
      guestHint: "Gäste lesen für einige Stunden über einen QR-Code die Texte mit. Nur für den privaten Rahmen: Liedtexte sind meist geschützt, und dieser Schalter gibt dir keine Rechte daran.",
      noticeTitle: "7. Deine Verantwortung",
      notice: "Du betreibst diese Zentrale, nicht die Entwickler der Software. Du bist für sie und für das verantwortlich, was andere darauf speichern.",
      noticeLink: "Hinweise für Betreiber",
      noticeUrl: "https://github.com/tvyzqx/songsetcentral-server/blob/main/docs/anleitung/rechtliches.de.md",
      noticeRead: "Ich habe die Hinweise für Betreiber gelesen. Bevor andere mitmachen, veröffentliche ich eigene Nutzungsbedingungen, einen Datenschutztext und, wo nötig, ein Impressum.",
      nextTitle: "Bevor andere mitmachen", next: "Hinterlege Impressum, Datenschutz und Nutzungsbedingungen. Vorlagen findest du auf der Betreiberseite:",
      warnLocal: "Diese Adresse funktioniert nur auf diesem Computer. Trage hier die Adresse ein, unter der andere Geräte ihn erreichen, zum Beispiel http://192.168.1.20:8090.",
      warnHttp: "Ohne https kann im selben WLAN jemand mitlesen. Für zu Hause ist das vertretbar. Aus dem Internet darf die Zentrale so nicht erreichbar sein.",
      submit: "Zentrale einrichten",
      working: "Wird eingerichtet …",
      doneTitle: "Fertig. Deine Zentrale läuft.",
      doneInvite: "Mit diesem Link oder QR-Code kommen die anderen in deine Gruppe:",
      copy: "Link kopieren", copied: "Kopiert",
      openApp: "App im Browser öffnen",
      expires: (d) => `Gültig bis ${d}. Neue Einladungen erstellst du jederzeit in der App unter „Gruppen“.`,
      ownTitle: "Deine eigene App verbinden",
      own: (a, m) => `Öffne in SongSetCentral Einstellungen → „Zentrale verbinden“ (ältere Fassungen: „Gruppen → +“), gib die Adresse ${a} ein und melde dich mit ${m} an.`,
      rightsTitle: "Noten und Rechte",
      rights: "Teile nur Noten, die ihr teilen dürft: gemeinfreie Musik, eigene Arrangements oder Noten, für die ihr eine Erlaubnis habt. Dafür seid ihr selbst verantwortlich.",
      qr: "QR-Code mit dem Einladungslink",
      errors: {
        notice: "Bitte lies die Hinweise für Betreiber und bestätige sie.",
        blank: "Bitte fülle alle Felder aus.",
        code: "Der Code stimmt nicht.",
        password: "Das Passwort braucht mindestens 8 Zeichen.",
        email: "Diese E-Mail-Adresse ist nicht gültig.",
        address: "Das ist keine Adresse wie https://chor.example.org.",
        done: "Diese Zentrale ist bereits eingerichtet.",
        offline: "Der Server antwortet nicht. Läuft er noch?",
        busy: "Zu viele Versuche. Warte einen Moment.",
        other: "Das hat nicht geklappt. Im Protokoll des Servers steht mehr.",
      },
    },
    en: {
      other_language: "Deutsch",
      imprint: "Legal notice",
      privacy: "Privacy policy",
      terms: "Terms of use",
      title: "Set up your server",
      intro: "This takes two minutes. Then you can invite the others.",
      codeTitle: "1. One-time code",
      code: "Code",
      codeHint: "It is shown in the window or log where you started the server. It keeps anybody else from taking over your server.",
      orgTitle: "2. Your community",
      organization: "Name of the organization",
      organizationHint: "For example your club, your school or simply the name of your band.",
      group: "First group",
      groupHint: "For example “Chamber choir”. You add more groups later in the app.",
      kind: "Kind of group",
      choir: "Choir", band: "Band", orchestra: "Orchestra / ensemble", club: "Club", school: "School / class", other: "Something else",
      accountTitle: "3. Your account",
      firstName: "First name", lastName: "Last name", email: "Email", password: "Password",
      passwordHint: "At least 8 characters. It is only used on this server.",
      addressTitle: "4. Address of the server",
      address: "Address",
      addressHint: "All invitation links start with it. It is usually right already.",
      privateTitle: "5. Private libraries",
      privateLabel: "Who may sync their own songs through this server?",
      privateOff: "Nobody", privateOn: "Everybody with an account", privateOrganizations: "Each organization decides for its members",
      privateHint: "A private library brings a person's own songs to all their devices. Nobody else sees them. You can change this later at /operator.",
      guestTitle: "6. Sing together",
      guestLabel: "Who may show a set to guests without an account?",
      guestOn: "Everybody who plans sets", guestOrganizations: "Each organization decides",
      guestHint: "Guests read the lyrics for some hours, by QR code. For private occasions only: most lyrics are protected, and this switch gives you no rights to them.",
      noticeTitle: "7. Your responsibility",
      notice: "You run this server, not the developers of the software. You are responsible for it and for what others store on it.",
      noticeLink: "Notes for operators",
      noticeUrl: "https://github.com/tvyzqx/songsetcentral-server/blob/main/docs/anleitung/rechtliches.en.md",
      noticeRead: "I have read the notes for operators. Before others join, I publish my own terms of use, a privacy policy and, where required, a legal notice.",
      nextTitle: "Before others join", next: "Add a legal notice, a privacy policy and terms of use. Templates are on the operator page:",
      warnLocal: "This address only works on this computer. Enter the address other devices reach it at, for example http://192.168.1.20:8090.",
      warnHttp: "Without https, somebody in the same Wi-Fi can read along. That is acceptable at home. The server must not be reachable from the internet like this.",
      submit: "Set up the server",
      working: "Setting up …",
      doneTitle: "Done. Your server is running.",
      doneInvite: "The others join your group with this link or QR code:",
      copy: "Copy link", copied: "Copied",
      openApp: "Open the app in the browser",
      expires: (d) => `Valid until ${d}. You create new invitations any time in the app under “Groups”.`,
      ownTitle: "Connect your own app",
      own: (a, m) => `In SongSetCentral open Settings → “Connect a server” (older versions: “Groups → +”), enter the address ${a} and sign in with ${m}.`,
      rightsTitle: "Scores and copyright",
      rights: "Only share scores you may share: music in the public domain, your own arrangements or scores you have permission for. That is your own responsibility.",
      qr: "QR code with the invitation link",
      errors: {
        notice: "Please read the notes for operators and confirm them.",
        blank: "Please fill in all fields.",
        code: "The code is wrong.",
        password: "The password needs at least 8 characters.",
        email: "This email address is not valid.",
        address: "This is not an address like https://choir.example.org.",
        done: "This server is already set up.",
        offline: "The server does not answer. Is it still running?",
        busy: "Too many attempts. Wait a moment.",
        other: "That did not work. The server's log says more.",
      },
    },
  };

  const $ = (id) => document.getElementById(id);
  const form = $("form");
  let lang = (navigator.language || "").toLowerCase().startsWith("de") ? "de" : "en";
  let result = null;
  let failure = "";
  const t = () => TEXTS[lang];

  function warnAddress() {
    const value = $("address").value.trim();
    const warning = $("address-warning");
    const local = /^https?:\/\/(localhost|127\.[\d.]+)(:|\/|$)/i.test(value);
    const http = /^http:\/\//i.test(value);
    warning.hidden = !local && !http;
    warning.textContent = local ? t().warnLocal : t().warnHttp;
  }

  function render() {
    document.documentElement.lang = lang;
    for (const el of document.querySelectorAll("[data-t]")) el.textContent = t()[el.dataset.t];
    $("language").textContent = t().other_language;
    $("notice-link").href = t().noticeUrl;
    $("language").lang = lang === "de" ? "en" : "de";
    $("error").hidden = !failure;
    $("error").textContent = failure ? t().errors[failure] : "";
    warnAddress();
    if (result) {
      const until = new Date(result.expires.replace(" ", "T"));
      $("link").textContent = result.url;
      $("expires").textContent = t().expires(until.toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }));
      $("own").textContent = t().own(result.address, result.email);
      $("open").hidden = !result.web;
      const qr = qrcode(0, "M");
      qr.addData(result.url);
      qr.make();
      const img = new Image();
      img.src = qr.createDataURL(8, 0);
      img.alt = t().qr;
      $("qr").replaceChildren(img);
    }
  }

  function fail(kind, field) {
    failure = kind;
    render();
    const input = field && $(field);
    if (input) {
      input.setAttribute("aria-invalid", "true");
      input.focus();
    }
  }

  // The operator's own pages, if the server has any (lib/legal.js).
  async function showLegal() {
    try {
      const config = await (await fetch("/api/ssc/config")).json();
      for (const [id, url] of [["imprint", config.imprintUrl], ["privacy", config.privacyUrl], ["terms", config.termsUrl]]) {
        if (!url) continue;
        $(id).href = url;
        $(id).hidden = false;
        $("legal").hidden = false;
      }
    } catch (_) {
      // Without an answer the page works as before, only without the links.
    }
  }

  const FIELDS = ["code", "organization", "group", "first_name", "last_name", "email", "password", "address"];

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    failure = "";
    for (const name of [...FIELDS, "operator_notice"]) $(name).removeAttribute("aria-invalid");
    const body = { kind: $("kind").value, private_libraries: $("private_libraries").value, guest_sets: $("guest_sets").value, operator_notice: true };
    for (const name of FIELDS) {
      body[name] = name === "password" ? $(name).value : $(name).value.trim();
      if (!body[name]) return fail("blank", name);
    }
    if (body.password.length < 8) return fail("password", "password");
    if (!$("email").checkValidity()) return fail("email", "email");
    if (!$("operator_notice").checked) return fail("notice", "operator_notice");
    render();
    $("submit").disabled = true;
    $("submit").textContent = t().working;
    try {
      const response = await fetch("/api/ssc/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await response.json().catch(() => ({}));
      if (response.ok) {
        result = json;
        form.hidden = true;
        $("done").hidden = false;
        render();
        $("done").focus();
        window.scrollTo(0, 0);
        return;
      }
      if (response.status === 410) return fail("done");
      if (response.status === 429) return fail("busy");
      const field = Object.keys(json.data || {})[0];
      if (["code", "email", "password", "address"].includes(field)) return fail(field, field);
      fail("other");
    } catch (_) {
      fail("offline");
    } finally {
      $("submit").disabled = false;
      $("submit").textContent = t().submit;
    }
  });

  $("address").addEventListener("input", warnAddress);
  $("language").addEventListener("click", () => {
    lang = lang === "de" ? "en" : "de";
    render();
  });
  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(result.url);
    } catch (_) {
      // The clipboard needs https; select the link instead.
      const range = document.createRange();
      range.selectNodeContents($("link"));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      if (!document.execCommand("copy")) return;
    }
    $("copy").textContent = t().copied;
  });

  $("address").value = location.origin;
  render();
  showLegal();
})();
