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
      legalNotes: "Hinweise für Betreiber lesen", legalNotesUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.de.md",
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
      legalNotes: "Read the notes for operators", legalNotesUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.en.md",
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
    es: {
      legal: "Aspectos legales",
      legalText: "Quien opera un servidor es responsable de él. Añade aquí tu propia información. La aplicación la carga desde tu servidor y la marca como información del operador, no de la aplicación. En el navegador también aparece al pie de todas las páginas del servidor.",
      legalNotes: "Leer las indicaciones para operadores", legalNotesUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.es.md",
      legalTemplate: "Las plantillas no son asesoramiento jurídico y ningún profesional las ha revisado. Están escritas para servidores privados y gratuitos en Alemania, con canciones propias, obras de dominio público y licencias libres. En otros países vale tu propia legislación. Solo existen en alemán e inglés. Promete solo lo que vayas a cumplir.",
      kinds2: { imprint: "Aviso legal", privacy: "Privacidad", terms: "Condiciones de uso" },
      kindHints: {
        imprint: "Quién eres y cómo contactar contigo. También tiene que encontrarte quien tenga derechos sobre una canción.",
        privacy: "Qué datos guarda el servidor, para qué y durante cuánto tiempo.",
        terms: "Qué pueden guardar aquí los demás y qué no. Quien crea una cuenta las acepta: con el enlace del correo o, si no hay buzón configurado, en la aplicación. Si cambias el texto, la aplicación pide a todos que lo acepten de nuevo.",
      },
      legalDe: "Texto en alemán", legalEn: "Texto en inglés", legalFormat: "«# » al principio de la línea crea un título, «- » un punto de una lista. Quien use la página en otro idioma verá el texto en inglés o, si falta, en alemán.",
      legalInsert: "Insertar plantilla", legalReplace: "¿Sustituir el texto por la plantilla?", legalSave: "Guardar y publicar",
      legalMissing: "falta", legalThere: (d) => `publicado, versión del ${d}`, legalLinked: "dirección de la configuración", legalView: "Ver", legalEdit: "Cambiar el texto", legalWrite: "Escribir el texto",
      legalLinkedHint: "Si escribes aquí un texto, sustituye a esta dirección.",
      legalTodo: (list) => `Falta: ${list.join(", ")}. Añádelo antes de que participen otras personas.`,
      agreed: "Aceptaciones", agreedText: "Quién ha aceptado las condiciones de uso, cuándo, cómo y con qué texto. Si alguien borra su cuenta, desaparece también esta prueba.",
      agreedNow: "Versión actual", agreedCount: (a, b) => `${a} de ${b} cuentas las han aceptado`, agreedNone: "Todavía nadie.", agreedFind: "Nombre o correo", agreedSearch: "Buscar",
      agreedHead: ["Nombre", "Versión", "Cuándo", "Cómo"], agreedWays: { app: "en la aplicación", email: "con el enlace del correo" }, agreedMore: (n, all) => `Las ${n} más recientes de ${all}. Busca un nombre para encontrar otras.`,
      agreedWordings: "Texto de las versiones", agreedWording: (v) => `Versión ${v.version}, aceptada por primera vez el ${date(v.created)}, personas: ${v.people}${v.current ? " (actual)" : ""}`,
      agreedUrl: "El texto estaba en esta dirección; el servidor no conoce su contenido:",
      reports: "Denuncias", reportsText: "Lo que han denunciado los miembros. Míralo pronto; en caso de duda, bloquea primero y acláralo después.",
      reportsHow: "Al bloquear, el contenido desaparece de todos los dispositivos en cuanto se conectan y pasa a la papelera del grupo; después solo tú puedes recuperarlo. A los 30 días se borra para siempre y ya no se puede recuperar. Si alguien te avisa por correo, bórralo en la organización o pídeselo a sus admins.",
      reportsNone: "No hay denuncias.", reportsTodo: (n) => (n === 1 ? "Hay una denuncia abierta." : `Hay ${n} denuncias abiertas.`),
      reportStates: { open: "abierta", blocked: "bloqueado", restored: "desbloqueado", deleted: "borrado", closed: "resuelta" },
      reportReasons: { copyright: "Infringe derechos de autor", personal: "Muestra o nombra a alguien sin su consentimiento", illegal: "Ofensivo o prohibido", other: "Otra cosa" },
      reportKinds: { songs: "Canción", posts: "Aviso", song_media: "Grabación o enlace" },
      reportWhere: "Dónde", reportWhen: "Denunciado", reportWho: "Por", reportWhy: "Motivo", reportWhat: "Descripción", reportGone: "cuenta eliminada",
      reportContent: "Contenido", reportContents: { there: "visible", trash: "en la papelera", gone: "borrado para siempre" },
      reportNote: "Nota sobre tu decisión", reportDecided: "Decidido",
      reportBlock: "Bloquear", reportRestore: "Desbloquear", reportDelete: "Borrar para siempre", reportClose: "Resuelta, no hay que hacer nada",
      reportDeleteAsk: (x) => `¿Borrar para siempre «${x}» con todos sus archivos? Solo lo conservarán las copias antiguas.`,
      errors: {
        placeholders: "Rellena o borra primero todo lo que está entre [corchetes].", too_long: "El texto es demasiado largo.",
        gone: "El contenido ya se ha borrado para siempre.", finished: "Esta denuncia ya está cerrada.",
        still_blocked: "Desbloquea o borra primero el contenido.", not_blocked: "El contenido no está bloqueado.",
      },
    },
    fr: {
      legal: "Aspects juridiques",
      legalText: "La personne qui exploite un serveur en est responsable. Indiquez ici vos propres informations. L'application les charge depuis votre serveur et les présente comme des informations de l'exploitant, pas de l'application. Dans le navigateur, elles figurent aussi en bas de chaque page du serveur.",
      legalNotes: "Lire les conseils aux exploitants", legalNotesUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.fr.md",
      legalTemplate: "Les modèles ne sont pas un conseil juridique et aucun professionnel ne les a vérifiés. Ils sont écrits pour des serveurs privés et gratuits en Allemagne, avec vos propres chansons, des œuvres du domaine public et des licences libres. Ailleurs, c'est votre droit qui s'applique. Ils n'existent qu'en allemand et en anglais. Ne promettez que ce que vous tiendrez.",
      kinds2: { imprint: "Mentions légales", privacy: "Confidentialité", terms: "Conditions d'utilisation" },
      kindHints: {
        imprint: "Qui vous êtes et comment vous joindre. Les personnes qui ont des droits sur une chanson doivent aussi pouvoir vous trouver.",
        privacy: "Quelles données le serveur enregistre, pour quoi et combien de temps.",
        terms: "Ce que les autres peuvent enregistrer ici ou non. La personne qui crée un compte les accepte : par le lien de l'e-mail ou, si aucune boîte mail n'est configurée, dans l'application. Si vous modifiez le texte, l'application demande à tous un nouvel accord.",
      },
      legalDe: "Texte en allemand", legalEn: "Texte en anglais", legalFormat: "« # » en début de ligne crée un titre, « - » un élément de liste. Dans une autre langue, la page affiche le texte anglais ou, à défaut, l'allemand.",
      legalInsert: "Insérer le modèle", legalReplace: "Remplacer le texte par le modèle ?", legalSave: "Enregistrer et publier",
      legalMissing: "manque", legalThere: (d) => `publié, version du ${d}`, legalLinked: "adresse de la configuration", legalView: "Voir", legalEdit: "Modifier le texte", legalWrite: "Écrire le texte",
      legalLinkedHint: "Un texte écrit ici remplace cette adresse.",
      legalTodo: (list) => `Il manque : ${list.join(", ")}. Ajoutez-les avant que d'autres participent.`,
      agreed: "Accords", agreedText: "Qui a accepté les conditions d'utilisation, quand, comment et dans quelle rédaction. Si quelqu'un supprime son compte, cette preuve disparaît aussi.",
      agreedNow: "Version actuelle", agreedCount: (a, b) => `${a} comptes sur ${b} ont accepté`, agreedNone: "Personne pour l'instant.", agreedFind: "Nom ou e-mail", agreedSearch: "Rechercher",
      agreedHead: ["Nom", "Version", "Quand", "Comment"], agreedWays: { app: "dans l'application", email: "par le lien de l'e-mail" }, agreedMore: (n, all) => `Les ${n} plus récents sur ${all}. Cherchez un nom pour trouver les autres.`,
      agreedWordings: "Texte des versions", agreedWording: (v) => `Version ${v.version}, acceptée pour la première fois le ${date(v.created)}, personnes : ${v.people}${v.current ? " (actuelle)" : ""}`,
      agreedUrl: "Le texte se trouvait à cette adresse ; le serveur n'en connaît pas le contenu :",
      reports: "Signalements", reportsText: "Ce que des membres ont signalé. Regardez-le rapidement ; dans le doute, bloquez d'abord, puis clarifiez.",
      reportsHow: "Le blocage retire le contenu de tous les appareils dès qu'ils se connectent et le place dans la corbeille du groupe ; personne d'autre que vous ne peut alors le récupérer. Après 30 jours, il est supprimé définitivement et ne peut plus être récupéré. Si quelqu'un vous signale quelque chose par e-mail, supprimez-le dans l'organisation ou demandez-le à ses admins.",
      reportsNone: "Aucun signalement.", reportsTodo: (n) => (n <= 1 ? `${n} signalement est ouvert.` : `${n} signalements sont ouverts.`),
      reportStates: { open: "ouvert", blocked: "bloqué", restored: "débloqué", deleted: "supprimé", closed: "réglé" },
      reportReasons: { copyright: "Porte atteinte au droit d'auteur", personal: "Montre ou nomme quelqu'un sans son accord", illegal: "Injurieux ou interdit", other: "Autre chose" },
      reportKinds: { songs: "Morceau", posts: "Annonce", song_media: "Enregistrement ou lien" },
      reportWhere: "Où", reportWhen: "Signalé", reportWho: "Par", reportWhy: "Motif", reportWhat: "Description", reportGone: "compte supprimé",
      reportContent: "Contenu", reportContents: { there: "visible", trash: "dans la corbeille", gone: "supprimé définitivement" },
      reportNote: "Note sur votre décision", reportDecided: "Décidé",
      reportBlock: "Bloquer", reportRestore: "Débloquer", reportDelete: "Supprimer définitivement", reportClose: "Réglé, rien à faire",
      reportDeleteAsk: (x) => `Supprimer définitivement « ${x} » avec tous ses fichiers ? Seules d'anciennes sauvegardes le contiendront encore.`,
      errors: {
        placeholders: "Remplissez ou supprimez d'abord tout ce qui est entre [crochets].", too_long: "Le texte est trop long.",
        gone: "Le contenu est déjà supprimé définitivement.", finished: "Ce signalement est déjà clos.",
        still_blocked: "Débloquez ou supprimez d'abord le contenu.", not_blocked: "Le contenu n'est pas bloqué.",
      },
    },
    it: {
      legal: "Aspetti legali",
      legalText: "Chi gestisce un server ne è responsabile. Inserisci qui le tue informazioni. L'app le carica dal tuo server e le indica come informazioni del gestore, non dell'app. Nel browser compaiono anche in fondo a ogni pagina del server.",
      legalNotes: "Leggi le indicazioni per i gestori", legalNotesUrl: "https://github.com/tvyzqx/songvelope-server/blob/main/docs/anleitung/rechtliches.it.md",
      legalTemplate: "I modelli non sono una consulenza legale e nessun esperto li ha controllati. Sono scritti per server privati e gratuiti in Germania, con brani propri, opere di pubblico dominio e licenze libere. Altrove vale la tua legge. Esistono solo in tedesco e inglese. Prometti solo ciò che manterrai.",
      kinds2: { imprint: "Note legali", privacy: "Privacy", terms: "Condizioni d'uso" },
      kindHints: {
        imprint: "Chi sei e come contattarti. Deve poterti trovare anche chi ha diritti su un brano.",
        privacy: "Quali dati salva il server, per che cosa e per quanto tempo.",
        terms: "Che cosa gli altri possono salvare qui e che cosa no. Chi crea un account le accetta: con il link nell'e-mail o, se non c'è una casella impostata, nell'app. Se cambi il testo, l'app chiede a tutti di accettarlo di nuovo.",
      },
      legalDe: "Testo in tedesco", legalEn: "Testo in inglese", legalFormat: "«# » a inizio riga crea un titolo, «- » una voce di elenco. In un'altra lingua la pagina mostra il testo inglese o, se manca, quello tedesco.",
      legalInsert: "Inserisci modello", legalReplace: "Sostituire il testo con il modello?", legalSave: "Salva e pubblica",
      legalMissing: "manca", legalThere: (d) => `pubblicato, versione del ${d}`, legalLinked: "indirizzo dalla configurazione", legalView: "Mostra", legalEdit: "Modifica il testo", legalWrite: "Scrivi il testo",
      legalLinkedHint: "Un testo scritto qui sostituisce questo indirizzo.",
      legalTodo: (list) => `Manca: ${list.join(", ")}. Aggiungilo prima che altri partecipino.`,
      agreed: "Consensi", agreedText: "Chi ha accettato le condizioni d'uso, quando, come e con quale testo. Se qualcuno elimina l'account, sparisce anche questa prova.",
      agreedNow: "Versione attuale", agreedCount: (a, b) => `${a} account su ${b} hanno accettato`, agreedNone: "Ancora nessuno.", agreedFind: "Nome o e-mail", agreedSearch: "Cerca",
      agreedHead: ["Nome", "Versione", "Quando", "Come"], agreedWays: { app: "nell'app", email: "con il link nell'e-mail" }, agreedMore: (n, all) => `I ${n} più recenti di ${all}. Cerca un nome per trovarne altri.`,
      agreedWordings: "Testo delle versioni", agreedWording: (v) => `Versione ${v.version}, accettata per la prima volta il ${date(v.created)}, persone: ${v.people}${v.current ? " (attuale)" : ""}`,
      agreedUrl: "Il testo si trovava a questo indirizzo; il server non ne conosce il contenuto:",
      reports: "Segnalazioni", reportsText: "Ciò che i membri hanno segnalato. Guardalo presto; nel dubbio prima blocca e poi chiarisci.",
      reportsHow: "Il blocco toglie il contenuto da tutti i dispositivi appena si collegano e lo mette nel cestino del gruppo; poi solo tu puoi recuperarlo. Dopo 30 giorni viene eliminato definitivamente e non si può più recuperare. Se qualcuno ti segnala qualcosa per e-mail, eliminalo nell'organizzazione o chiedilo ai suoi admin.",
      reportsNone: "Nessuna segnalazione.", reportsTodo: (n) => (n === 1 ? "C'è una segnalazione aperta." : `Ci sono ${n} segnalazioni aperte.`),
      reportStates: { open: "aperta", blocked: "bloccato", restored: "sbloccato", deleted: "eliminato", closed: "risolta" },
      reportReasons: { copyright: "Viola il diritto d'autore", personal: "Mostra o nomina qualcuno senza consenso", illegal: "Offensivo o vietato", other: "Altro" },
      reportKinds: { songs: "Brano", posts: "Avviso", song_media: "Registrazione o link" },
      reportWhere: "Dove", reportWhen: "Segnalato", reportWho: "Da", reportWhy: "Motivo", reportWhat: "Descrizione", reportGone: "account eliminato",
      reportContent: "Contenuto", reportContents: { there: "visibile", trash: "nel cestino", gone: "eliminato definitivamente" },
      reportNote: "Nota sulla tua decisione", reportDecided: "Deciso",
      reportBlock: "Blocca", reportRestore: "Sblocca", reportDelete: "Elimina definitivamente", reportClose: "Risolta, niente da fare",
      reportDeleteAsk: (x) => `Eliminare definitivamente «${x}» con tutti i file? Solo i backup più vecchi lo conterranno ancora.`,
      errors: {
        placeholders: "Prima compila o cancella tutto ciò che è tra [parentesi quadre].", too_long: "Il testo è troppo lungo.",
        gone: "Il contenuto è già stato eliminato definitivamente.", finished: "Questa segnalazione è già chiusa.",
        still_blocked: "Prima sblocca o elimina il contenuto.", not_blocked: "Il contenuto non è bloccato.",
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
