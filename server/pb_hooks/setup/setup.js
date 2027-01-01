"use strict";
(() => {
  const TEXTS = {
    de: {
      language: "Sprache",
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
      noticeUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.de.md",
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
      own: (a, m) => `Öffne in Songvelope Einstellungen → „Zentrale verbinden“ (ältere Fassungen: „Gruppen → +“), gib die Adresse ${a} ein und melde dich mit ${m} an.`,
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
      language: "Language",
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
      noticeUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.en.md",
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
      own: (a, m) => `In Songvelope open Settings → “Connect a server” (older versions: “Groups → +”), enter the address ${a} and sign in with ${m}.`,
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
    es: {
      language: "Idioma",
      imprint: "Aviso legal",
      privacy: "Privacidad",
      terms: "Condiciones de uso",
      title: "Configurar tu servidor",
      intro: "Son dos minutos. Después ya puedes invitar a los demás.",
      codeTitle: "1. Código de un solo uso",
      code: "Código",
      codeHint: "Aparece en la ventana o en el registro donde has iniciado el servidor. Así nadie más puede quedarse con tu servidor.",
      orgTitle: "2. La comunidad",
      organization: "Nombre de la organización",
      organizationHint: "Por ejemplo la asociación, la escuela o simplemente el nombre de la banda.",
      group: "Primer grupo",
      groupHint: "Por ejemplo «Coro de cámara». Más adelante puedes añadir otros grupos en la aplicación.",
      kind: "Tipo de grupo",
      choir: "Coro", band: "Banda", orchestra: "Orquesta / conjunto", club: "Asociación", school: "Escuela / curso", other: "Otra cosa",
      accountTitle: "3. Tu cuenta",
      firstName: "Nombre", lastName: "Apellidos", email: "Correo electrónico", password: "Contraseña",
      passwordHint: "Al menos 8 caracteres. Solo vale en este servidor.",
      addressTitle: "4. Dirección del servidor",
      address: "Dirección",
      addressHint: "Todos los enlaces de invitación empiezan por ella. Casi siempre ya es correcta.",
      privateTitle: "5. Bibliotecas privadas",
      privateLabel: "¿Quién puede sincronizar sus propias canciones con este servidor?",
      privateOff: "Nadie", privateOn: "Cualquier persona con cuenta", privateOrganizations: "Cada organización decide para sus miembros",
      privateHint: "Una biblioteca privada lleva las canciones propias de una persona a todos sus dispositivos. Los demás no las ven. Puedes cambiarlo más tarde en /operator.",
      guestTitle: "6. Cantar juntos",
      guestLabel: "¿Quién puede mostrar una setlist a invitados sin cuenta?",
      guestOn: "Quienes planifican setlists", guestOrganizations: "Cada organización decide",
      guestHint: "Los invitados leen las letras durante unas horas con un código QR. Solo para el ámbito privado: la mayoría de las letras están protegidas, y este ajuste no te da ningún derecho sobre ellas.",
      noticeTitle: "7. Tu responsabilidad",
      notice: "Quien opera este servidor eres tú, no quienes desarrollan el programa. Eres responsable del servidor y de lo que otros guarden en él.",
      noticeLink: "Indicaciones para operadores",
      noticeUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.es.md",
      noticeRead: "He leído las indicaciones para operadores. Antes de que participen otras personas publicaré mis propias condiciones de uso, un texto de privacidad y, donde haga falta, un aviso legal.",
      nextTitle: "Antes de que participen otros", next: "Añade el aviso legal, la privacidad y las condiciones de uso. Hay plantillas en alemán e inglés en la página del operador:",
      warnLocal: "Esta dirección solo funciona en este ordenador. Escribe aquí la dirección con la que llegan a él los demás dispositivos, por ejemplo http://192.168.1.20:8090.",
      warnHttp: "Sin https, alguien en la misma red wifi puede leer los datos. En casa es aceptable. Así el servidor no debe ser accesible desde internet.",
      submit: "Configurar el servidor",
      working: "Configurando …",
      doneTitle: "Listo. Tu servidor está en marcha.",
      doneInvite: "Con este enlace o código QR los demás entran en tu grupo:",
      copy: "Copiar enlace", copied: "Copiado",
      openApp: "Abrir la aplicación en el navegador",
      expires: (d) => `Válido hasta el ${d}. Puedes crear nuevas invitaciones cuando quieras en la aplicación, en «Grupos».`,
      ownTitle: "Conectar tu propia aplicación",
      own: (a, m) => `Abre en Songvelope Ajustes → «Conectar un servidor», escribe la dirección ${a} e inicia sesión con ${m}.`,
      rightsTitle: "Partituras y derechos",
      rights: "Comparte solo partituras que se puedan compartir: música de dominio público, arreglos propios o partituras para las que haya permiso. De eso es responsable el propio grupo.",
      qr: "Código QR con el enlace de invitación",
      errors: {
        notice: "Lee las indicaciones para operadores y confírmalas.",
        blank: "Rellena todos los campos.",
        code: "El código no es correcto.",
        password: "La contraseña necesita al menos 8 caracteres.",
        email: "Esta dirección de correo no es válida.",
        address: "Esto no es una dirección como https://coro.example.org.",
        done: "Este servidor ya está configurado.",
        offline: "El servidor no responde. ¿Sigue en marcha?",
        busy: "Demasiados intentos. Espera un momento.",
        other: "No ha funcionado. El registro del servidor dice más.",
      },
    },
    fr: {
      language: "Langue",
      imprint: "Mentions légales",
      privacy: "Confidentialité",
      terms: "Conditions d'utilisation",
      title: "Configurer votre serveur",
      intro: "Cela prend deux minutes. Ensuite, vous pourrez inviter les autres.",
      codeTitle: "1. Code à usage unique",
      code: "Code",
      codeHint: "Il s'affiche dans la fenêtre ou le journal où vous avez démarré le serveur. Personne d'autre ne peut ainsi prendre le contrôle de votre serveur.",
      orgTitle: "2. Votre communauté",
      organization: "Nom de l'organisation",
      organizationHint: "Par exemple l'association, l'école ou simplement le nom de votre groupe.",
      group: "Premier groupe",
      groupHint: "Par exemple « Chœur de chambre ». Vous ajouterez d'autres groupes plus tard dans l'application.",
      kind: "Type de groupe",
      choir: "Chœur", band: "Groupe de musique", orchestra: "Orchestre / ensemble", club: "Association", school: "École / cours", other: "Autre chose",
      accountTitle: "3. Votre compte",
      firstName: "Prénom", lastName: "Nom", email: "E-mail", password: "Mot de passe",
      passwordHint: "Au moins 8 caractères. Il ne vaut que sur ce serveur.",
      addressTitle: "4. Adresse du serveur",
      address: "Adresse",
      addressHint: "Tous les liens d'invitation commencent par elle. Le plus souvent, elle est déjà juste.",
      privateTitle: "5. Bibliothèques privées",
      privateLabel: "Qui peut synchroniser ses propres morceaux avec ce serveur ?",
      privateOff: "Personne", privateOn: "Toute personne qui a un compte", privateOrganizations: "Chaque organisation décide pour ses membres",
      privateHint: "Une bibliothèque privée apporte les morceaux d'une personne sur tous ses appareils. Les autres ne les voient pas. Vous pourrez changer cela plus tard sous /operator.",
      guestTitle: "6. Chanter ensemble",
      guestLabel: "Qui peut montrer une setlist à des invités sans compte ?",
      guestOn: "Toutes les personnes qui planifient des setlists", guestOrganizations: "Chaque organisation décide",
      guestHint: "Les invités lisent les paroles pendant quelques heures grâce à un code QR. Uniquement dans un cadre privé : les paroles sont le plus souvent protégées, et ce réglage ne vous donne aucun droit sur elles.",
      noticeTitle: "7. Votre responsabilité",
      notice: "C'est vous qui exploitez ce serveur, pas les développeurs du logiciel. Vous êtes responsable du serveur et de ce que d'autres y enregistrent.",
      noticeLink: "Conseils aux exploitants",
      noticeUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.fr.md",
      noticeRead: "J'ai lu les conseils aux exploitants. Avant que d'autres participent, je publie mes propres conditions d'utilisation, un texte sur la confidentialité et, si nécessaire, des mentions légales.",
      nextTitle: "Avant que d'autres participent", next: "Ajoutez les mentions légales, la confidentialité et les conditions d'utilisation. Des modèles en allemand et en anglais se trouvent sur la page de l'exploitant :",
      warnLocal: "Cette adresse ne fonctionne que sur cet ordinateur. Saisissez l'adresse à laquelle les autres appareils le joignent, par exemple http://192.168.1.20:8090.",
      warnHttp: "Sans https, quelqu'un dans le même réseau wifi peut lire les échanges. À la maison, c'est acceptable. Le serveur ne doit pas être joignable ainsi depuis internet.",
      submit: "Configurer le serveur",
      working: "Configuration en cours …",
      doneTitle: "Terminé. Votre serveur fonctionne.",
      doneInvite: "Avec ce lien ou ce code QR, les autres rejoignent votre groupe :",
      copy: "Copier le lien", copied: "Copié",
      openApp: "Ouvrir l'application dans le navigateur",
      expires: (d) => `Valable jusqu'au ${d}. Vous créez de nouvelles invitations à tout moment dans l'application, sous « Groupes ».`,
      ownTitle: "Connecter votre propre application",
      own: (a, m) => `Dans Songvelope, ouvrez Réglages → « Connecter un serveur », saisissez l'adresse ${a} et connectez-vous avec ${m}.`,
      rightsTitle: "Partitions et droits",
      rights: "Ne partagez que les partitions que vous avez le droit de partager : musique du domaine public, vos propres arrangements ou partitions pour lesquelles vous avez une autorisation. Vous en êtes vous-mêmes responsables.",
      qr: "Code QR avec le lien d'invitation",
      errors: {
        notice: "Veuillez lire les conseils aux exploitants et les confirmer.",
        blank: "Veuillez remplir tous les champs.",
        code: "Le code est incorrect.",
        password: "Le mot de passe doit avoir au moins 8 caractères.",
        email: "Cette adresse e-mail n'est pas valable.",
        address: "Ce n'est pas une adresse comme https://choeur.example.org.",
        done: "Ce serveur est déjà configuré.",
        offline: "Le serveur ne répond pas. Fonctionne-t-il encore ?",
        busy: "Trop de tentatives. Attendez un instant.",
        other: "Cela n'a pas fonctionné. Le journal du serveur en dit plus.",
      },
    },
    it: {
      language: "Lingua",
      imprint: "Note legali",
      privacy: "Privacy",
      terms: "Condizioni d'uso",
      title: "Configura il tuo server",
      intro: "Bastano due minuti. Poi puoi invitare gli altri.",
      codeTitle: "1. Codice monouso",
      code: "Codice",
      codeHint: "Si trova nella finestra o nel registro in cui hai avviato il server. Così nessun altro può impadronirsi del tuo server.",
      orgTitle: "2. La vostra comunità",
      organization: "Nome dell'organizzazione",
      organizationHint: "Per esempio l'associazione, la scuola o semplicemente il nome della vostra band.",
      group: "Primo gruppo",
      groupHint: "Per esempio «Coro da camera». Altri gruppi li aggiungi più tardi nell'app.",
      kind: "Tipo di gruppo",
      choir: "Coro", band: "Band", orchestra: "Orchestra / ensemble", club: "Associazione", school: "Scuola / corso", other: "Altro",
      accountTitle: "3. Il tuo account",
      firstName: "Nome", lastName: "Cognome", email: "E-mail", password: "Password",
      passwordHint: "Almeno 8 caratteri. Vale solo su questo server.",
      addressTitle: "4. Indirizzo del server",
      address: "Indirizzo",
      addressHint: "Tutti i link d'invito iniziano così. Di solito è già giusto.",
      privateTitle: "5. Librerie private",
      privateLabel: "Chi può sincronizzare i propri brani con questo server?",
      privateOff: "Nessuno", privateOn: "Chiunque abbia un account", privateOrganizations: "Ogni organizzazione decide per i propri membri",
      privateHint: "Una libreria privata porta i brani di una persona su tutti i suoi dispositivi. Gli altri non li vedono. Puoi cambiarlo più tardi in /operator.",
      guestTitle: "6. Cantare insieme",
      guestLabel: "Chi può mostrare una scaletta a ospiti senza account?",
      guestOn: "Chi pianifica le scalette", guestOrganizations: "Ogni organizzazione decide",
      guestHint: "Gli ospiti leggono i testi per qualche ora tramite un codice QR. Solo in ambito privato: i testi sono per lo più protetti, e questa impostazione non ti dà alcun diritto su di essi.",
      noticeTitle: "7. La tua responsabilità",
      notice: "A gestire questo server sei tu, non chi sviluppa il software. Sei responsabile del server e di ciò che altri vi salvano.",
      noticeLink: "Indicazioni per i gestori",
      noticeUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.it.md",
      noticeRead: "Ho letto le indicazioni per i gestori. Prima che altri partecipino, pubblico le mie condizioni d'uso, un testo sulla privacy e, dove serve, le note legali.",
      nextTitle: "Prima che altri partecipino", next: "Aggiungi note legali, privacy e condizioni d'uso. Nella pagina del gestore trovi modelli in tedesco e inglese:",
      warnLocal: "Questo indirizzo funziona solo su questo computer. Inserisci qui l'indirizzo con cui lo raggiungono gli altri dispositivi, per esempio http://192.168.1.20:8090.",
      warnHttp: "Senza https qualcuno nella stessa rete Wi-Fi può leggere i dati. A casa è accettabile. Così il server non deve essere raggiungibile da internet.",
      submit: "Configura il server",
      working: "Configurazione in corso …",
      doneTitle: "Fatto. Il tuo server è in funzione.",
      doneInvite: "Con questo link o codice QR gli altri entrano nel tuo gruppo:",
      copy: "Copia link", copied: "Copiato",
      openApp: "Apri l'app nel browser",
      expires: (d) => `Valido fino al ${d}. Nuovi inviti li crei quando vuoi nell'app, in «Gruppi».`,
      ownTitle: "Collegare la tua app",
      own: (a, m) => `Apri in Songvelope Impostazioni → «Collega un server», inserisci l'indirizzo ${a} e accedi con ${m}.`,
      rightsTitle: "Spartiti e diritti",
      rights: "Condividi solo spartiti che potete condividere: musica di pubblico dominio, arrangiamenti vostri o spartiti per cui avete un permesso. Di questo siete responsabili voi stessi.",
      qr: "Codice QR con il link d'invito",
      errors: {
        notice: "Leggi le indicazioni per i gestori e confermale.",
        blank: "Compila tutti i campi.",
        code: "Il codice non è corretto.",
        password: "La password deve avere almeno 8 caratteri.",
        email: "Questo indirizzo e-mail non è valido.",
        address: "Questo non è un indirizzo come https://coro.example.org.",
        done: "Questo server è già configurato.",
        offline: "Il server non risponde. È ancora in funzione?",
        busy: "Troppi tentativi. Aspetta un momento.",
        other: "Non ha funzionato. Il registro del server dice di più.",
      },
    },
  };

  const $ = (id) => document.getElementById(id);
  const form = $("form");
  const LANGUAGES = { de: "Deutsch", en: "English", es: "Español", fr: "Français", it: "Italiano" };
  let lang = (navigator.languages || [navigator.language])
    .map((x) => String(x || "").toLowerCase().split("-")[0]).find((x) => LANGUAGES[x]) || "en";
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
    $("language").value = lang;
    $("language").setAttribute("aria-label", t().language);
    $("notice-link").href = t().noticeUrl;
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
  for (const [code, name] of Object.entries(LANGUAGES)) {
    const option = new Option(name, code);
    option.lang = code;
    $("language").append(option);
  }
  $("language").addEventListener("change", () => {
    lang = $("language").value;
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
