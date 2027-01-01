"use strict";
// What /account and /operator share: language, building elements, the API.
// Everything a server or a person wrote is set as text, never as HTML.
const SSC = (() => {
  /// The languages of the pages, by their own names; the same as in lib/lang.js.
  const LANGUAGES = { de: "Deutsch", en: "English", es: "Español", fr: "Français", it: "Italiano" };
  const LOCALES = { de: "de-DE", en: "en-GB", es: "es-ES", fr: "fr-FR", it: "it-IT" };
  let lang = [localStorage.getItem("ssc-lang"), ...(navigator.languages || [navigator.language])]
    .map((x) => String(x || "").toLowerCase().split("-")[0]).find((x) => LANGUAGES[x]) || "en";
  let render = () => {};
  let texts = {};

  const COMMON = {
    de: {
      language: "Sprache", imprint: "Impressum", privacy: "Datenschutz", terms: "Nutzungsbedingungen", email: "E-Mail", password: "Passwort", signIn: "Anmelden",
      signOut: "Abmelden", working: "Einen Moment …", retry: "Noch einmal versuchen", copy: "Kopieren", copied: "Kopiert",
      errors: {
        credentials: "E-Mail oder Passwort stimmt nicht.", offline: "Die Zentrale antwortet nicht. Läuft sie noch?",
        busy: "Zu viele Versuche. Warte eine Minute.", session: "Deine Anmeldung ist abgelaufen. Melde dich noch einmal an.",
        other: "Das hat nicht geklappt. Versuche es noch einmal.", unverified: "Bestätige zuerst deine E-Mail-Adresse. Der Link liegt in deinem Postfach.",
      },
    },
    en: {
      language: "Language", imprint: "Legal notice", privacy: "Privacy policy", terms: "Terms of use", email: "Email", password: "Password", signIn: "Sign in",
      signOut: "Sign out", working: "One moment …", retry: "Try again", copy: "Copy", copied: "Copied",
      errors: {
        credentials: "The email or the password is wrong.", offline: "The server does not answer. Is it still running?",
        busy: "Too many attempts. Wait a minute.", session: "Your session has ended. Sign in again.",
        other: "That did not work. Please try again.", unverified: "Confirm your email address first. The link is in your mailbox.",
      },
    },
    es: {
      language: "Idioma", imprint: "Aviso legal", privacy: "Privacidad", terms: "Condiciones de uso", email: "Correo electrónico", password: "Contraseña", signIn: "Iniciar sesión",
      signOut: "Cerrar sesión", working: "Un momento …", retry: "Reintentar", copy: "Copiar", copied: "Copiado",
      errors: {
        credentials: "El correo o la contraseña no son correctos.", offline: "El servidor no responde. ¿Sigue en marcha?",
        busy: "Demasiados intentos. Espera un minuto.", session: "Tu sesión ha caducado. Inicia sesión de nuevo.",
        other: "No ha funcionado. Inténtalo de nuevo.", unverified: "Confirma primero tu dirección de correo. El enlace está en tu buzón.",
      },
    },
    fr: {
      language: "Langue", imprint: "Mentions légales", privacy: "Confidentialité", terms: "Conditions d'utilisation", email: "E-mail", password: "Mot de passe", signIn: "Se connecter",
      signOut: "Se déconnecter", working: "Un instant …", retry: "Réessayer", copy: "Copier", copied: "Copié",
      errors: {
        credentials: "L'e-mail ou le mot de passe est incorrect.", offline: "Le serveur ne répond pas. Fonctionne-t-il encore ?",
        busy: "Trop de tentatives. Attendez une minute.", session: "Votre session a expiré. Reconnectez-vous.",
        other: "Cela n'a pas fonctionné. Réessayez.", unverified: "Confirmez d'abord votre adresse e-mail. Le lien se trouve dans votre boîte de réception.",
      },
    },
    it: {
      language: "Lingua", imprint: "Note legali", privacy: "Privacy", terms: "Condizioni d'uso", email: "E-mail", password: "Password", signIn: "Accedi",
      signOut: "Esci", working: "Un momento …", retry: "Riprova", copy: "Copia", copied: "Copiato",
      errors: {
        credentials: "L'e-mail o la password non è corretta.", offline: "Il server non risponde. È ancora in funzione?",
        busy: "Troppi tentativi. Aspetta un minuto.", session: "La tua sessione è scaduta. Accedi di nuovo.",
        other: "Non ha funzionato. Riprova.", unverified: "Conferma prima il tuo indirizzo e-mail. Il link è nella tua casella di posta.",
      },
    },
  };

  const t = () => ({ ...COMMON[lang], ...texts[lang], errors: { ...COMMON[lang].errors, ...(texts[lang].errors || {}) } });

  /// h("button.small", {type: "button", onclick}, "Text", child, …)
  function h(tag, props, ...children) {
    const [name, ...classes] = tag.split(".");
    const el = document.createElement(name);
    if (classes.length) el.className = classes.join(" ");
    for (const [key, value] of Object.entries(props || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key.startsWith("on")) el.addEventListener(key.substring(2), value);
      else if (value === true) el.setAttribute(key, "");
      else if (key === "value") el.value = value;
      else el.setAttribute(key, value);
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return el;
  }

  /// An error of the API: {status, code, field}.
  class ApiError extends Error {
    constructor(status, json) {
      super((json && json.message) || `HTTP ${status}`);
      this.status = status;
      const data = (json && json.data) || {};
      this.field = Object.keys(data)[0] || "";
      this.code = (data[this.field] && data[this.field].code) || "";
    }
  }

  /// One signed-in session per page, kept until the tab is closed.
  function session(collection) {
    const key = `ssc-${collection}`;
    let saved = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(key));
    } catch (_) {
      saved = null;
    }
    const s = {
      get user() { return saved && saved.record; },
      async api(method, path, body) {
        let response;
        try {
          response = await fetch(path, {
            method,
            cache: "no-store",
            headers: {
              ...(saved ? { Authorization: saved.token } : {}),
              ...(body ? { "Content-Type": "application/json" } : {}),
              // This page always fits its server (ADR-0029).
              "X-SSC-Version": "9999.0.0",
            },
            body: body ? JSON.stringify(body) : undefined,
          });
        } catch (_) {
          throw new ApiError(0, {});
        }
        const json = await response.json().catch(() => ({}));
        if (response.status === 401 && saved) {
          s.signOut();
          const error = new ApiError(401, json);
          error.code = "session";
          throw error;
        }
        if (!response.ok) throw new ApiError(response.status, json);
        return json;
      },
      async all(collection, query) {
        const r = await s.api("GET", `/api/collections/${collection}/records?perPage=500&${new URLSearchParams(query)}`);
        return r.items;
      },
      async signIn(identity, password) {
        saved = null;
        const r = await s.api("POST", `/api/collections/${collection}/auth-with-password`, { identity, password });
        saved = { token: r.token, record: { id: r.record.id, email: r.record.email || identity, name: r.record.name || "" } };
        sessionStorage.setItem(key, JSON.stringify(saved));
      },
      signOut() {
        saved = null;
        sessionStorage.removeItem(key);
      },
      get token() { return saved && saved.token; },
    };
    return s;
  }

  function explain(error) {
    const e = t().errors;
    if (e[error.code]) return e[error.code];
    if (error.status === 0) return e.offline;
    if (error.status === 429) return e.busy;
    if (error.code === "email_not_verified") return e.unverified;
    return e.other;
  }

  function field(label, props, hint) {
    const id = `f-${Math.random().toString(36).slice(2)}`;
    const input = h("input", { id, ...props, "aria-describedby": hint ? `${id}-hint` : undefined });
    return { input, node: h("div", {}, h("label", { for: id }, label), input, hint && h("p.hint", { id: `${id}-hint` }, hint)) };
  }

  /// A button that is off while its work runs; problems appear beside it.
  function action(label, work, className) {
    const problem = h("span.error", { role: "alert", hidden: true });
    const button = h(`button.small${className ? `.${className}` : ""}`, { type: "button" }, label);
    button.addEventListener("click", async () => {
      button.disabled = true;
      problem.hidden = true;
      button.textContent = t().working;
      try {
        await work();
      } catch (error) {
        problem.textContent = explain(error);
        problem.hidden = false;
        if (error.code === "session") setTimeout(render, 1500);
      }
      button.disabled = false;
      button.textContent = label;
    });
    return h("span.row", {}, button, problem);
  }

  /// The form to sign in; [after] runs when it worked.
  function signInForm(s, { title, intro, notice, extra }, after) {
    const mail = field(t().email, { type: "email", autocomplete: "username", required: true });
    const pass = field(t().password, { type: "password", autocomplete: "current-password", required: true });
    const problem = h("p.error", { role: "alert", hidden: !notice }, notice || "");
    const submit = h("button", { type: "submit" }, t().signIn);
    const form = h("form", { novalidate: true },
      h("h1", {}, title), h("p", {}, intro),
      h("section", {}, mail.node, pass.node, problem, h("div.row", {}, submit), extra));
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!mail.input.value.trim() || !pass.input.value) {
        (mail.input.value.trim() ? pass : mail).input.focus();
        return;
      }
      submit.disabled = true;
      problem.hidden = true;
      try {
        await s.signIn(mail.input.value.trim(), pass.input.value);
        await after();
      } catch (error) {
        problem.textContent = error.status === 400 ? t().errors.credentials : explain(error);
        problem.hidden = false;
        submit.disabled = false;
        pass.input.select();
      }
    });
    return form;
  }

  function table(label, head, rows) {
    return h("div.table", { tabindex: "0", role: "region", "aria-label": label },
      h("table", {},
        h("thead", {}, h("tr", {}, head.map((x) => h(`th${x.number ? ".number" : ""}`, { scope: "col" }, x.text ?? x)))),
        h("tbody", {}, rows.map((r) => h("tr", {}, r.map((c, i) => h(`td${head[i].number ? ".number" : ""}`, { "data-label": head[i].text ?? head[i] },
          c === "" || c === null ? null : h("span", {}, c))))))));
  }

  const date = (value, time) => {
    if (!value) return "–";
    const d = new Date(typeof value === "number" ? value : value.replace(" ", "T"));
    return Number.isNaN(d.getTime()) ? "–" : d.toLocaleString(LOCALES[lang],
      time ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
  };
  const size = (bytes) => {
    const units = lang === "fr" ? ["octets", "Ko", "Mo", "Go", "To"] : ["Byte", "KB", "MB", "GB", "TB"];
    let n = Number(bytes) || 0;
    let i = 0;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
    return `${n.toLocaleString(LOCALES[lang], { maximumFractionDigits: i > 1 ? 1 : 0 })} ${units[i]}`;
  };

  function copyButton(text) {
    const button = h("button.small.secondary", { type: "button" }, t().copy);
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = t().copied;
      } catch (_) {
        // Without https there is no clipboard; the text can be selected.
      }
    });
    return button;
  }

  async function legal() {
    try {
      const config = await (await fetch("/api/ssc/config")).json();
      const links = [["imprint", config.imprintUrl], ["privacy", config.privacyUrl], ["terms", config.termsUrl]].filter(([, url]) => url);
      document.getElementById("legal").replaceChildren(...links.map(([name, url]) => h("a", { href: url }, t()[name])));
    } catch (_) {
      // Only the links are missing then.
    }
  }

  function start(pageTexts, draw) {
    texts = pageTexts;
    const choice = document.getElementById("language");
    for (const [code, name] of Object.entries(LANGUAGES)) choice.append(h("option", { value: code, lang: code }, name));
    render = () => {
      document.documentElement.lang = lang;
      document.title = `${t().title} – Songvelope`;
      choice.value = lang;
      choice.setAttribute("aria-label", t().language);
      legal();
      return draw(document.getElementById("main"));
    };
    choice.addEventListener("change", () => {
      lang = choice.value;
      localStorage.setItem("ssc-lang", lang);
      render();
    });
    render();
  }

  return { h, t, session, field, action, signInForm, table, date, size, copyButton, explain, start, ApiError, get lang() { return lang; }, refresh: () => render() };
})();
