/// <reference path="../../pb_data/types.d.ts" />

// Mails to people about their account: the texts, and
// another try when the mail server does not take one.

/// Minutes until the next try, by the number of tries before.
const WAIT = [1, 5, 15, 60, 180, 360, 720];
/// A mail that could not be sent for this long is of no use any more.
const GIVE_UP = 24 * 60 * 60;
const STATE = "mail";
const BUSY = "sscMailRetry";

const TEXTS = {
  de: {
    hello: (name) => (name ? `Hallo ${name},` : "Hallo,"),
    copy: "Falls der Knopf nicht geht, öffne diese Adresse:",
    from: (url) => `Diese Nachricht kommt von der Songvelope-Zentrale ${url}.`,
    passwordReset: {
      subject: "Neues Passwort für Songvelope",
      lead: "für dein Konto wurde ein neues Passwort angefordert. Lege es hier fest:",
      button: "Neues Passwort festlegen",
      note: (t) => `Der Link gilt ${t}. Warst du das nicht, kannst du diese Nachricht löschen; dein Passwort bleibt, wie es ist.`,
    },
    verification: {
      subject: "Bestätige deine E-Mail-Adresse für Songvelope",
      lead: "willkommen bei Songvelope. Bestätige bitte, dass diese Adresse dir gehört:",
      button: "Adresse bestätigen",
      note: (t) => `Der Link gilt ${t}. Hast du kein Konto angelegt, kannst du diese Nachricht löschen.`,
    },
    authAlert: {
      subject: "Neue Anmeldung bei Songvelope",
      lead: "bei deinem Konto hat sich ein neues Gerät angemeldet:",
      button: "Konto öffnen",
      note: () => "Warst du das, ist alles gut. Wenn nicht: Ändere auf der Kontoseite dein Passwort, das meldet alle Geräte ab.",
    },
    test: {
      subject: "Test der Songvelope-Zentrale",
      text: (url) => `Diese Testnachricht kommt von deiner Songvelope-Zentrale ${url}. Der Mailversand funktioniert.`,
    },
    minutes: (n) => `${n} Minuten`,
    hours: (n) => (n === 1 ? "eine Stunde" : `${n} Stunden`),
  },
  en: {
    hello: (name) => (name ? `Hello ${name},` : "Hello,"),
    copy: "If the button does not work, open this address:",
    from: (url) => `This message comes from the Songvelope server ${url}.`,
    passwordReset: {
      subject: "New password for Songvelope",
      lead: "somebody asked for a new password for your account. Choose it here:",
      button: "Choose a new password",
      note: (t) => `The link is valid for ${t}. If this was not you, delete this message; your password stays as it is.`,
    },
    verification: {
      subject: "Confirm your email address for Songvelope",
      lead: "welcome to Songvelope. Please confirm that this address is yours:",
      button: "Confirm address",
      note: (t) => `The link is valid for ${t}. If you did not create an account, delete this message.`,
    },
    authAlert: {
      subject: "New sign-in to Songvelope",
      lead: "a new device signed in to your account:",
      button: "Open account",
      note: () => "If this was you, all is well. If not, change your password on the account page; that signs out every device.",
    },
    test: {
      subject: "Test of the Songvelope server",
      text: (url) => `This test message comes from your Songvelope server ${url}. Sending mail works.`,
    },
    minutes: (n) => `${n} minutes`,
    hours: (n) => (n === 1 ? "one hour" : `${n} hours`),
  },
  es: {
    hello: (name) => (name ? `Hola, ${name}:` : "Hola:"),
    copy: "Si el botón no funciona, abre esta dirección:",
    from: (url) => `Este mensaje viene del servidor de Songvelope ${url}.`,
    passwordReset: {
      subject: "Nueva contraseña para Songvelope",
      lead: "Se ha pedido una nueva contraseña para tu cuenta. Elígela aquí:",
      button: "Elegir una nueva contraseña",
      note: (t) => `El enlace vale durante ${t}. Si no lo has pedido, puedes borrar este mensaje; tu contraseña sigue igual.`,
    },
    verification: {
      subject: "Confirma tu dirección de correo para Songvelope",
      lead: "Te damos la bienvenida a Songvelope. Confirma que esta dirección es tuya:",
      button: "Confirmar dirección",
      note: (t) => `El enlace vale durante ${t}. Si no has creado ninguna cuenta, puedes borrar este mensaje.`,
    },
    authAlert: {
      subject: "Nuevo inicio de sesión en Songvelope",
      lead: "Un dispositivo nuevo ha iniciado sesión en tu cuenta:",
      button: "Abrir la cuenta",
      note: () => "Si has sido tú, todo está bien. Si no, cambia tu contraseña en la página de la cuenta; eso cierra la sesión en todos los dispositivos.",
    },
    test: {
      subject: "Prueba del servidor de Songvelope",
      text: (url) => `Este mensaje de prueba viene de tu servidor de Songvelope ${url}. El envío de correo funciona.`,
    },
    minutes: (n) => `${n} minutos`,
    hours: (n) => (n === 1 ? "una hora" : `${n} horas`),
  },
  fr: {
    hello: (name) => (name ? `Bonjour ${name},` : "Bonjour,"),
    copy: "Si le bouton ne fonctionne pas, ouvrez cette adresse :",
    from: (url) => `Ce message vient du serveur Songvelope ${url}.`,
    passwordReset: {
      subject: "Nouveau mot de passe pour Songvelope",
      lead: "un nouveau mot de passe a été demandé pour votre compte. Choisissez-le ici :",
      button: "Choisir un nouveau mot de passe",
      note: (t) => `Le lien est valable ${t}. Si vous n'avez rien demandé, vous pouvez supprimer ce message ; votre mot de passe reste inchangé.`,
    },
    verification: {
      subject: "Confirmez votre adresse e-mail pour Songvelope",
      lead: "bienvenue sur Songvelope. Merci de confirmer que cette adresse est la vôtre :",
      button: "Confirmer l'adresse",
      note: (t) => `Le lien est valable ${t}. Si vous n'avez pas créé de compte, vous pouvez supprimer ce message.`,
    },
    authAlert: {
      subject: "Nouvelle connexion à Songvelope",
      lead: "un nouvel appareil s'est connecté à votre compte :",
      button: "Ouvrir le compte",
      note: () => "Si c'était vous, tout va bien. Sinon, changez votre mot de passe sur la page du compte ; cela déconnecte tous les appareils.",
    },
    test: {
      subject: "Test du serveur Songvelope",
      text: (url) => `Ce message de test vient de votre serveur Songvelope ${url}. L'envoi d'e-mails fonctionne.`,
    },
    minutes: (n) => `${n} minutes`,
    hours: (n) => (n === 1 ? "une heure" : `${n} heures`),
  },
  it: {
    hello: (name) => (name ? `Ciao ${name},` : "Ciao,"),
    copy: "Se il pulsante non funziona, apri questo indirizzo:",
    from: (url) => `Questo messaggio arriva dal server Songvelope ${url}.`,
    passwordReset: {
      subject: "Nuova password per Songvelope",
      lead: "è stata richiesta una nuova password per il tuo account. Sceglila qui:",
      button: "Scegli una nuova password",
      note: (t) => `Il link vale ${t}. Se non l'hai chiesta tu, puoi eliminare questo messaggio; la tua password resta com'è.`,
    },
    verification: {
      subject: "Conferma il tuo indirizzo e-mail per Songvelope",
      lead: "ti diamo il benvenuto in Songvelope. Conferma che questo indirizzo è tuo:",
      button: "Conferma indirizzo",
      note: (t) => `Il link vale ${t}. Se non hai creato un account, puoi eliminare questo messaggio.`,
    },
    authAlert: {
      subject: "Nuovo accesso a Songvelope",
      lead: "un nuovo dispositivo ha effettuato l'accesso al tuo account:",
      button: "Apri l'account",
      note: () => "Se eri tu, va tutto bene. Altrimenti cambia la password nella pagina dell'account: così esci da tutti i dispositivi.",
    },
    test: {
      subject: "Prova del server Songvelope",
      text: (url) => `Questo messaggio di prova arriva dal tuo server Songvelope ${url}. L'invio delle e-mail funziona.`,
    },
    minutes: (n) => `${n} minuti`,
    hours: (n) => (n === 1 ? "un'ora" : `${n} ore`),
  },
};

/// PocketBase's own English texts. A template the operator wrote in the admin
/// pages stays.
const UNTOUCHED = {
  passwordReset: ["resetPasswordTemplate", "Click on the button below to reset your password."],
  verification: ["verificationTemplate", "Click on the button below to verify your email address."],
};

function escapeHtml(text) {
  return require(`${__hooks}/lib/invites.js`).escapeHtml(text);
}

function isUntouched(users, kind) {
  if (kind === "authAlert") return users.authAlert.emailTemplate.body.indexOf("We noticed a login to your") >= 0;
  const [template, sentence] = UNTOUCHED[kind];
  return users[template].body.indexOf(sentence) >= 0;
}

/// The languages of a mail to [user]: the one their browser or app asked in
/// last, otherwise German and English.
function languages(app, user) {
  const known = app.store().get(`sscMailLang:${user.id}`);
  return known && TEXTS[known] ? [known] : ["de", "en"];
}

/// Remembers the language of a request that leads to a mail.
function rememberLanguage(e) {
  const lang = require(`${__hooks}/lib/lang.js`).accepted(e.requestInfo().headers["accept_language"]);
  if (!e.record || !lang) return;
  e.app.store().set(`sscMailLang:${e.record.id}`, lang);
}

/// Puts our text into the message of a mail hook.
function write(e, kind) {
  const user = e.record;
  if (!isUntouched(user.collection(), kind)) return;
  const base = require(`${__hooks}/lib/invites.js`).baseUrl(e.app);
  const token = String((e.meta || {}).token || "");
  const link = kind === "authAlert"
    ? `${base}/account`
    : `${base}/${kind === "passwordReset" ? "reset-password" : "confirm-email"}/${token}`;
  const seconds = kind === "authAlert"
    ? 0
    : Number(user.collection()[kind === "passwordReset" ? "passwordResetToken" : "verificationToken"].duration);
  const info = kind === "authAlert" ? String((e.meta || {}).info || "") : "";
  const name = user.getString("first_name") || user.getString("name");
  const subjects = [];
  const plain = [];
  const html = [];
  for (const lang of languages(e.app, user)) {
    const t = TEXTS[lang];
    const m = t[kind];
    const valid = seconds >= 3600 ? t.hours(Math.round(seconds / 3600)) : t.minutes(Math.round(seconds / 60));
    subjects.push(m.subject);
    const paragraphs = [t.hello(name), m.lead].concat(info ? [info] : []);
    // Without https://, so mail programs offer only the one link that counts.
    const from = t.from(base.replace(/^https?:\/\//, ""));
    plain.push([...paragraphs, link, m.note(valid), from].join("\n\n"));
    html.push(
      `<div lang="${lang}">` +
        paragraphs.map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("") +
        `<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 20px;` +
        `background:#b62435;color:#ffffff;border-radius:8px;font-weight:700;text-decoration:none">` +
        `${escapeHtml(m.button)}</a></p>` +
        `<p>${escapeHtml(m.note(valid))}</p>` +
        `<p style="font-size:14px;color:#665e54">${escapeHtml(t.copy)}<br>` +
        `<a href="${escapeHtml(link)}" style="color:#b62435;word-break:break-all">${escapeHtml(link)}</a></p>` +
        `<p style="font-size:14px;color:#665e54">${escapeHtml(from)}</p></div>`,
    );
  }
  e.message.subject = subjects.join(" · ");
  e.message.text = plain.join("\n\n– – –\n\n") + "\n";
  e.message.html =
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>` +
    `<body style="margin:0;background:#faf7ef;color:#241d14;font:16px/1.5 system-ui,-apple-system,sans-serif">` +
    `<div style="background:#b62435;color:#ffffff;padding:14px 20px;font-weight:800;font-style:italic">SONGVELOPE</div>` +
    `<div style="max-width:544px;padding:8px 20px 32px">` +
    html.join(`<hr style="border:0;border-top:1px solid #d8d2c4;margin:24px 0">`) +
    `</div></body></html>`;
}

/// Sends an account mail (the hook's `e.next()`); one that fails waits for
/// another try. The person was told "a mail is on its way" either way.
function send(e, kind) {
  write(e, kind);
  try {
    e.next();
  } catch (err) {
    // A hint about a sign-in is worth nothing later, and must not stand in
    // the way of the sign-in itself.
    if (kind !== "authAlert") later(e.app, kind, e.record);
    return;
  }
  if (kind !== "authAlert") done(e.app, kind, e.record.id);
}

const now = () => Math.floor(Date.now() / 1000);

function row(app, kind, userId) {
  const found = new DynamicModel({ tries: 0, created: 0 });
  try {
    app.db().newQuery("SELECT tries, created FROM ssc_mail_queue WHERE kind = {:kind} AND user = {:user}")
      .bind({ kind, user: userId }).one(found);
    return { tries: Number(found.tries), created: Number(found.created) };
  } catch (_) {
    return null;
  }
}

function later(app, kind, user) {
  const before = row(app, kind, user.id);
  const tries = before ? before.tries + 1 : 0;
  const created = before ? before.created : now();
  if (now() - created > GIVE_UP) {
    done(app, kind, user.id);
    app.logger().error("A mail was given up after a day", "kind", kind);
    return;
  }
  const wait = WAIT[Math.min(tries, WAIT.length - 1)] * 60;
  app
    .db()
    .newQuery(
      "INSERT INTO ssc_mail_queue (kind, user, email, tries, created, next) " +
        "VALUES ({:kind}, {:user}, {:email}, {:tries}, {:created}, {:next}) ON CONFLICT (kind, user) DO UPDATE SET " +
        "email = excluded.email, tries = excluded.tries, next = excluded.next",
    )
    .bind({ kind, user: user.id, email: user.email(), tries, created, next: now() + wait })
    .execute();
}

function done(app, kind, userId) {
  app.db().newQuery("DELETE FROM ssc_mail_queue WHERE kind = {:kind} AND user = {:user}")
    .bind({ kind, user: userId }).execute();
}

function waiting(app) {
  const found = new DynamicModel({ n: 0 });
  app.db().newQuery("SELECT COUNT(*) AS n FROM ssc_mail_queue").one(found);
  return Number(found.n);
}

/// Every minute: the mails that are due, oldest first. Stops at the first
/// that fails: the others would fail, too.
function retry(app) {
  // A mail server that hangs: the run of the next minute must not send the
  // same mails a second time.
  const busy = Number(app.store().get(BUSY) || 0);
  if (busy > Date.now() - 10 * 60 * 1000) return;
  app.store().set(BUSY, Date.now());
  try {
    sendDue(app);
  } finally {
    app.store().remove(BUSY);
  }
}

function sendDue(app) {
  const due = arrayOf(new DynamicModel({ kind: "", user: "", email: "" }));
  app.db().newQuery("SELECT kind, user, email FROM ssc_mail_queue WHERE next <= {:now} ORDER BY created LIMIT 50")
    .bind({ now: now() }).all(due);
  for (const entry of due) {
    let user = null;
    try {
      user = app.findRecordById("users", entry.user);
    } catch (_) {
      user = null;
    }
    // Gone, moved to another address, or confirmed meanwhile.
    if (!user || user.email() !== entry.email || (entry.kind === "verification" && user.verified())) {
      done(app, entry.kind, entry.user);
      continue;
    }
    if (entry.kind === "passwordReset") $mails.sendRecordPasswordReset(app, user);
    else $mails.sendRecordVerification(app, user);
    if (row(app, entry.kind, entry.user)) return;
  }
}

/// Notes for the operator whether the mail server took the last mail. No
/// addresses and no contents.
function track(e) {
  const state = require(`${__hooks}/lib/state.js`);
  const last = state.get(e.app, STATE) || {};
  try {
    e.next();
  } catch (err) {
    state.note(e.app, STATE, { ...last, failedAt: new Date().toISOString(), error: clean(e, err) });
    throw err;
  }
  state.note(e.app, STATE, { sentAt: new Date().toISOString() });
}

/// The mail server's answer without the addresses in it.
function clean(e, err) {
  let text = String(err).replace(/^GoError: /, "").substring(0, 300);
  text = text.replace(/[^\s<>"']+@[^\s<>"',;:]+/g, "…");
  return text;
}

/// A mail to the operator, to see that it arrives.
function test(app, to, lang) {
  const meta = app.settings().meta;
  const t = (TEXTS[lang] || TEXTS.en).test;
  const text = t.text(require(`${__hooks}/lib/invites.js`).baseUrl(app));
  app.newMailClient().send(
    new MailerMessage({
      from: { address: meta.senderAddress, name: meta.senderName },
      to: [{ address: to }],
      subject: t.subject,
      text,
      html: `<p>${escapeHtml(text)}</p>`,
    }),
  );
}

module.exports = { STATE, rememberLanguage, send, retry, waiting, track, test };
