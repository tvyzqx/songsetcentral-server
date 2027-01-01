"use strict";
(() => {
  const { h, t, action, signInForm, table, date, size } = SSC;
  const me = SSC.session("_superusers");

  const TEXTS = {
    de: {
      title: "Zentrale verwalten",
      intro: "Für alle, die diese Zentrale betreiben. Melde dich mit dem Zugang zur Verwaltung an, nicht mit deinem Songvelope-Konto.",
      how: "Noch keinen Zugang? Linux: sudo songsetcentral admin DEINE@MAIL. Docker: docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert DEINE@MAIL PASSWORT",
      privacy: "Hier stehen Namen, Rollen und Zahlen, aber keine Songtitel, Texte oder Termine; nur bei einer Meldung den gemeldeten Titel. Private Bibliotheken erscheinen nur als Zahl.",
      sections: { overview: "Überblick", organizations: "Organisationen", accounts: "Konten", rules: "Regeln", legal: "Rechtliches", reports: "Meldungen", operation: "Betrieb" }, nav: "Bereiche",
      overview: "Überblick", version: "Version", address: "Adresse", since: "Läuft seit", counts: "Bestand", songs: "Songs", todo: "Braucht deine Aufmerksamkeit", todoNone: "Alles in Ordnung", toOperation: "Zum Betrieb",
      disk: "Speicherplatz", database: "Datenbank", files: "Noten und Dateien", backups: "Sicherungen", free: "Frei", unknown: "nicht bekannt (Container)",
      check: "Prüfung", checkText: "Prüft Adresse, https, Proxy, Echtzeit, E-Mail, Schreibrechte, Platz und Uhrzeit und sagt, was zu tun ist.",
      startCheck: "Jetzt prüfen", realtime: "Echtzeit im Browser", realtimeOk: "Änderungen kommen in diesem Browser sofort an.",
      realtimeBad: "Die offene Leitung kommt in diesem Browser nicht an.", realtimeFix: "Der Proxy hält Antworten zurück. nginx: proxy_buffering off; und proxy_read_timeout 360s;",
      levels: { ok: "in Ordnung", hint: "Hinweis", warn: "Warnung", error: "Fehler" },
      last: "Letzte Sicherung", schedule: "Zeitplan", scheduleOff: "ausgeschaltet", keep: (cron, n) => `${cron} (die letzten ${n} bleiben)`,
      second: "Zweite Kopie", copyNone: "keine eingerichtet", copyOk: (d) => `zuletzt ${d}`, copyBad: "fehlgeschlagen", copyWaits: "folgt gleich", encrypted: "verschlüsselt",
      trial: "Probe-Wiederherstellung", trialNone: "noch keine", none: "noch keine",
      backupNow: "Jetzt sichern", tryNow: "Wiederherstellung proben", all: (n) => `Alle Sicherungen (${n})`, cName: "Name", cWhen: "Wann", cSize: "Größe",
      trialOk: (r) => `Gelungen: ${r.counts.users} Konten, ${r.counts.songs} Stücke und ${r.counts.files} Dateien sind vollständig.`,
      mail: "E-Mail", mailOff: "Kein Postfach eingetragen. „Passwort vergessen“ und das Bestätigen neuer Konten funktionieren so nicht.", mailSent: "Zuletzt verschickt", mailFailed: "Zuletzt fehlgeschlagen", mailWaiting: "Warten auf einen neuen Versuch",
      mailTest: "Testmail an mich", mailTestOk: (m) => `Verschickt an ${m}. Sieh auch im Spam-Ordner nach.`,
      mailText: "Über dieses Postfach verschickt die Zentrale Links zum Bestätigen neuer Konten, für vergessene Passwörter und Meldungen an dich. Die Daten bekommst du von deinem Mailanbieter; manche verlangen ein eigenes App-Passwort.",
      mailBox: "Postfach", mailVia: (b) => `${b.from} über ${b.host}:${b.port}`, mailSet: "Postfach eintragen", mailChange: "Postfach ändern",
      mailHost: "Mailserver (SMTP)", mailPort: "Port", mailPortHint: "Meist 587, bei manchen Anbietern 465.", mailUser: "Benutzername", mailPass: "Passwort", mailPassKept: "Gespeichert. Leer lassen, um es zu behalten.", mailFrom: "Absenderadresse",
      mailSave: "Testmail senden und speichern", mailSaveHint: (m) => `Gespeichert wird nur, wenn die Testmail an ${m} hinausgeht.`, mailSaved: (m) => `Gespeichert. Die Testmail an ${m} ist unterwegs.`,
      mailBad: (x) => `Nicht gespeichert, die Testmail ging nicht hinaus: ${x}. Stimmen Mailserver, Port, Benutzername und Passwort? Manche Anbieter verlangen ein App-Passwort, und der Absender muss die Adresse des Postfachs sein.`,
      mailPlain: "Das Passwort liegt unverschlüsselt in der Datenbank und in den Sicherungen. Nimm am besten ein eigenes Postfach oder ein App-Passwort.",
      mailRemove: "Postfach entfernen", mailRemoveAsk: "Postfach entfernen? Dann gehen keine E-Mails mehr hinaus, und neue Konten werden ohne Bestätigung angelegt.",
      mailFixed: "Das Postfach steht in der Konfiguration der Zentrale (SSC_SMTP_HOST) und lässt sich nur dort ändern.",
      confirmMail: "Neue Konten bestätigen", confirmMailText: "Neue Personen bekommen einen Link per E-Mail. Auf der Seite dahinter lesen sie deine Nutzungsbedingungen und stimmen zu; erst dann können sie sich anmelden. Konten von vorher sind nicht betroffen.",
      confirmMailModes: { auto: "Mit Link in einer E-Mail (empfohlen)", off: "Ohne E-Mail" }, confirmMailOff: "Wirkt, sobald ein Postfach eingetragen ist. Bis dahin stimmen neue Personen in der App zu.",
      confirmMailFixed: "Festgelegt durch SSC_EMAIL_VERIFICATION in der Konfiguration.",
      own: "Private Bibliotheken", ownText: "Damit gleichen Personen ihre eigenen Stücke zwischen ihren Geräten ab. Andere sehen sie nicht. Wer die Datenbank verwaltet, kann technisch trotzdem hineinsehen.",
      ownWho: "Wer darf das?", ownModes: { off: "Niemand", on: "Jede Person mit Konto", organizations: "Jede Organisation entscheidet" },
      ownOrgs: "Der Schalter für die Organisationen steht in der App und ist anfangs aus. Es reicht, wenn eine Organisation es erlaubt.",
      ownLimit: "Speicherplatz je Person (MB)", ownSave: "Speichern",
      ownCount: "Bestand", ownCountText: (o) => `${o.count}, zusammen ${size(o.usedBytes)}`,
      ownEnding: "Laufen aus", ownEndingText: "Niemand erlaubt sie mehr. Sie lassen sich noch höchstens 30 Tage lesen und auf Geräte abgleichen, dann werden sie hier gelöscht.",
      ownDelete: "Sofort löschen", ownAsk: (n) => `${n} private Bibliotheken jetzt endgültig von der Zentrale löschen? Auf den Geräten bleibt, was dort schon abgeglichen ist. Ältere Sicherungen enthalten sie weiter.`,
      ownWord: "LÖSCHEN", ownType: (w) => `Zur Bestätigung ${w} eingeben:`,
      guests: "Gemeinsam singen", guestsText: "Zeigt Gästen eine Setliste für einige Stunden zum Mitsingen, ohne App und ohne Konto. Nur für den privaten Rahmen: Liedtexte sind meist geschützt, und der Schalter gibt niemandem Rechte daran.",
      guestsWho: "Wer darf freigeben?", guestsModes: { off: "Niemand", on: "Alle, die Setlisten planen", organizations: "Jede Organisation entscheidet" },
      guestsOrgs: "Der Schalter für die Organisationen steht in der App und ist anfangs aus. „Niemand“ beendet laufende Freigaben sofort.", guestsCount: "Gerade frei",
      errorsTitle: "Fehler", errorsText: "Probleme der Zentrale aus den letzten Tagen, ohne Namen und Inhalte.", noErrors: "Keine Fehler.", cWhat: "Was", cWhy: "Meldung", cCount: "Anzahl",
      reload: "Neu laden",
    },
    en: {
      title: "Managing the server",
      intro: "For everybody who runs this server. Sign in with the access to the administration, not with your Songvelope account.",
      how: "No access yet? Linux: sudo songsetcentral admin YOUR@MAIL. Docker: docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert YOUR@MAIL PASSWORD",
      privacy: "Here are names, roles and numbers, but no song titles, texts or dates; only for a report the title reported. Private libraries appear only as a number.",
      sections: { overview: "Overview", organizations: "Organizations", accounts: "Accounts", rules: "Rules", legal: "Legal", reports: "Reports", operation: "Operation" }, nav: "Sections",
      overview: "Overview", version: "Version", address: "Address", since: "Running since", counts: "Contents", songs: "Songs", todo: "Needs your attention", todoNone: "Everything is fine", toOperation: "To operation",
      disk: "Disk space", database: "Database", files: "Scores and files", backups: "Backups", free: "Free", unknown: "not known (container)",
      check: "Check", checkText: "Checks address, https, proxy, realtime, email, write access, space and clock, and says what to do.",
      startCheck: "Check now", realtime: "Realtime in the browser", realtimeOk: "Changes arrive in this browser at once.",
      realtimeBad: "The open line does not arrive in this browser.", realtimeFix: "The proxy holds answers back. nginx: proxy_buffering off; and proxy_read_timeout 360s;",
      levels: { ok: "fine", hint: "note", warn: "warning", error: "error" },
      last: "Latest backup", schedule: "Schedule", scheduleOff: "turned off", keep: (cron, n) => `${cron} (the last ${n} stay)`,
      second: "Second copy", copyNone: "not set up", copyOk: (d) => `last ${d}`, copyBad: "failed", copyWaits: "follows soon", encrypted: "encrypted",
      trial: "Trial restore", trialNone: "none yet", none: "none yet",
      backupNow: "Back up now", tryNow: "Try a restore", all: (n) => `All backups (${n})`, cName: "Name", cWhen: "When", cSize: "Size",
      trialOk: (r) => `It worked: ${r.counts.users} accounts, ${r.counts.songs} songs and ${r.counts.files} files are complete.`,
      mail: "Email", mailOff: "No mailbox is configured. “Forgot password” and confirming new accounts do not work like this.", mailSent: "Last sent", mailFailed: "Last failure", mailWaiting: "Waiting for another try",
      mailTest: "Test mail to me", mailTestOk: (m) => `Sent to ${m}. Look in the spam folder, too.`,
      mailText: "Through this mailbox the server sends links to confirm new accounts and for forgotten passwords, and reports to you. Your mail provider gives you the details; some want a separate app password.",
      mailBox: "Mailbox", mailVia: (b) => `${b.from} through ${b.host}:${b.port}`, mailSet: "Enter a mailbox", mailChange: "Change the mailbox",
      mailHost: "Mail server (SMTP)", mailPort: "Port", mailPortHint: "Mostly 587, with some providers 465.", mailUser: "User name", mailPass: "Password", mailPassKept: "Saved. Leave empty to keep it.", mailFrom: "Sender address",
      mailSave: "Send test mail and save", mailSaveHint: (m) => `Saved only if the test mail to ${m} goes out.`, mailSaved: (m) => `Saved. The test mail to ${m} is on its way.`,
      mailBad: (x) => `Not saved, the test mail did not go out: ${x}. Are mail server, port, user name and password right? Some providers want an app password, and the sender has to be the address of the mailbox.`,
      mailPlain: "The password is stored unencrypted in the database and the backups. Best use a separate mailbox or an app password.",
      mailRemove: "Remove mailbox", mailRemoveAsk: "Remove the mailbox? Then no more mails go out, and new accounts are made without confirmation.",
      mailFixed: "The mailbox is in the configuration of the server (SSC_SMTP_HOST) and can only be changed there.",
      confirmMail: "Confirming new accounts", confirmMailText: "New people get a link by email. On the page behind it they read your terms of use and agree; only then can they sign in. Accounts from before are not affected.",
      confirmMailModes: { auto: "With a link in an email (recommended)", off: "Without email" }, confirmMailOff: "Takes effect as soon as there is a mailbox. Until then new people agree in the app.",
      confirmMailFixed: "Set by SSC_EMAIL_VERIFICATION in the configuration.",
      own: "Private libraries", ownText: "With them people sync their own songs between their devices. Nobody else sees them. Whoever runs the database can technically look inside all the same.",
      ownWho: "Who may?", ownModes: { off: "Nobody", on: "Everybody with an account", organizations: "Each organization decides" },
      ownOrgs: "The switch for the organizations is in the app and off at first. One organization that allows it is enough.",
      ownLimit: "Space per person (MB)", ownSave: "Save",
      ownCount: "Contents", ownCountText: (o) => `${o.count}, together ${size(o.usedBytes)}`,
      ownEnding: "Ending", ownEndingText: "Nobody allows them any more. They can be read and synced to devices for at most 30 more days, then they are deleted here.",
      ownDelete: "Delete now", ownAsk: (n) => `Delete ${n} private libraries from the server for good, now? What is on the devices already stays there. Older backups still contain them.`,
      ownWord: "DELETE", ownType: (w) => `Type ${w} to confirm:`,
      guests: "Sing together", guestsText: "Shows a set to guests for some hours, without the app and without an account. For private occasions only: most lyrics are protected, and this switch gives nobody rights to them.",
      guestsWho: "Who may do that?", guestsModes: { off: "Nobody", on: "Everybody who plans sets", organizations: "Each organization decides" },
      guestsOrgs: "The switch for the organizations is in the app and off at first. “Nobody” ends what is shown at the moment at once.", guestsCount: "Shown right now",
      errorsTitle: "Errors", errorsText: "Problems of the server in the last days, without names and contents.", noErrors: "No errors.", cWhat: "What", cWhy: "Message", cCount: "Count",
      reload: "Reload",
    },
    es: {
      title: "Administrar el servidor",
      intro: "Para quienes operan este servidor. Inicia sesión con el acceso de administración, no con tu cuenta de Songvelope.",
      how: "¿Aún sin acceso? Linux: sudo songsetcentral admin TU@CORREO. Docker: docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert TU@CORREO CONTRASEÑA",
      privacy: "Aquí aparecen nombres, funciones y números, pero ningún título de canción, texto ni fecha; solo en una denuncia, el título denunciado. Las bibliotecas privadas aparecen únicamente como número.",
      sections: { overview: "Resumen", organizations: "Organizaciones", accounts: "Cuentas", rules: "Reglas", legal: "Aspectos legales", reports: "Denuncias", operation: "Funcionamiento" }, nav: "Secciones",
      overview: "Resumen", version: "Versión", address: "Dirección", since: "En marcha desde", counts: "Contenido", songs: "Canciones", todo: "Necesita tu atención", todoNone: "Todo en orden", toOperation: "Ir a Funcionamiento",
      disk: "Espacio en disco", database: "Base de datos", files: "Partituras y archivos", backups: "Copias de seguridad", free: "Libre", unknown: "desconocido (contenedor)",
      check: "Comprobación", checkText: "Comprueba dirección, https, proxy, tiempo real, correo, permisos de escritura, espacio y hora, y dice qué hay que hacer.",
      startCheck: "Comprobar ahora", realtime: "Tiempo real en el navegador", realtimeOk: "Los cambios llegan al momento a este navegador.",
      realtimeBad: "La conexión abierta no llega a este navegador.", realtimeFix: "El proxy retiene las respuestas. nginx: proxy_buffering off; y proxy_read_timeout 360s;",
      levels: { ok: "en orden", hint: "nota", warn: "aviso", error: "error" },
      last: "Última copia", schedule: "Horario", scheduleOff: "desactivado", keep: (cron, n) => `${cron} (se conservan las últimas ${n})`,
      second: "Segunda copia", copyNone: "sin configurar", copyOk: (d) => `última: ${d}`, copyBad: "ha fallado", copyWaits: "se hará enseguida", encrypted: "cifrada",
      trial: "Restauración de prueba", trialNone: "aún ninguna", none: "aún ninguna",
      backupNow: "Hacer una copia ahora", tryNow: "Probar la restauración", all: (n) => `Todas las copias (${n})`, cName: "Nombre", cWhen: "Cuándo", cSize: "Tamaño",
      trialOk: (r) => `Ha funcionado: están completas ${r.counts.users} cuentas, ${r.counts.songs} canciones y ${r.counts.files} archivos.`,
      mail: "Correo", mailOff: "No hay ningún buzón configurado. Así no funcionan «¿Has olvidado la contraseña?» ni la confirmación de cuentas nuevas.", mailSent: "Último envío", mailFailed: "Último fallo", mailWaiting: "Esperando otro intento",
      mailTest: "Enviarme un correo de prueba", mailTestOk: (m) => `Enviado a ${m}. Mira también en la carpeta de spam.`,
      mailText: "Con este buzón, el servidor envía enlaces para confirmar cuentas nuevas y para contraseñas olvidadas, y avisos para ti. Los datos te los da tu proveedor de correo; algunos exigen una contraseña de aplicación propia.",
      mailBox: "Buzón", mailVia: (b) => `${b.from} a través de ${b.host}:${b.port}`, mailSet: "Configurar un buzón", mailChange: "Cambiar el buzón",
      mailHost: "Servidor de correo (SMTP)", mailPort: "Puerto", mailPortHint: "Casi siempre 587; con algunos proveedores, 465.", mailUser: "Usuario", mailPass: "Contraseña", mailPassKept: "Guardada. Deja el campo vacío para conservarla.", mailFrom: "Dirección del remitente",
      mailSave: "Enviar correo de prueba y guardar", mailSaveHint: (m) => `Solo se guarda si sale el correo de prueba a ${m}.`, mailSaved: (m) => `Guardado. El correo de prueba a ${m} está en camino.`,
      mailBad: (x) => `No se ha guardado, el correo de prueba no ha salido: ${x}. ¿Son correctos el servidor de correo, el puerto, el usuario y la contraseña? Algunos proveedores exigen una contraseña de aplicación, y el remitente tiene que ser la dirección del buzón.`,
      mailPlain: "La contraseña se guarda sin cifrar en la base de datos y en las copias de seguridad. Lo mejor es usar un buzón aparte o una contraseña de aplicación.",
      mailRemove: "Quitar el buzón", mailRemoveAsk: "¿Quitar el buzón? Entonces no saldrá ningún correo y las cuentas nuevas se crearán sin confirmación.",
      mailFixed: "El buzón está en la configuración del servidor (SSC_SMTP_HOST) y solo se puede cambiar allí.",
      confirmMail: "Confirmar cuentas nuevas", confirmMailText: "Las personas nuevas reciben un enlace por correo. En la página a la que lleva leen tus condiciones de uso y las aceptan; solo entonces pueden iniciar sesión. Las cuentas anteriores no se ven afectadas.",
      confirmMailModes: { auto: "Con un enlace en un correo (recomendado)", off: "Sin correo" }, confirmMailOff: "Tiene efecto en cuanto haya un buzón configurado. Hasta entonces, las personas nuevas aceptan en la aplicación.",
      confirmMailFixed: "Fijado por SSC_EMAIL_VERIFICATION en la configuración.",
      own: "Bibliotecas privadas", ownText: "Con ellas, cada persona sincroniza sus propias canciones entre sus dispositivos. Los demás no las ven. Aun así, quien administra la base de datos puede técnicamente mirar dentro.",
      ownWho: "¿Quién puede?", ownModes: { off: "Nadie", on: "Cualquier persona con cuenta", organizations: "Cada organización decide" },
      ownOrgs: "El ajuste para las organizaciones está en la aplicación y al principio está desactivado. Basta con que una organización lo permita.",
      ownLimit: "Espacio por persona (MB)", ownSave: "Guardar",
      ownCount: "Contenido", ownCountText: (o) => `${o.count}, en total ${size(o.usedBytes)}`,
      ownEnding: "Terminan", ownEndingText: "Ya nadie las permite. Se pueden leer y sincronizar en los dispositivos durante 30 días como máximo; después se borran aquí.",
      ownDelete: "Borrar ya", ownAsk: (n) => `¿Borrar ya para siempre del servidor ${n} bibliotecas privadas? En los dispositivos queda lo que ya esté sincronizado. Las copias antiguas siguen conteniéndolas.`,
      ownWord: "BORRAR", ownType: (w) => `Para confirmar, escribe ${w}:`,
      guests: "Cantar juntos", guestsText: "Muestra una setlist a invitados durante unas horas para que canten, sin aplicación y sin cuenta. Solo para el ámbito privado: la mayoría de las letras están protegidas, y este ajuste no da a nadie derechos sobre ellas.",
      guestsWho: "¿Quién puede compartir?", guestsModes: { off: "Nadie", on: "Quienes planifican setlists", organizations: "Cada organización decide" },
      guestsOrgs: "El ajuste para las organizaciones está en la aplicación y al principio está desactivado. «Nadie» termina al momento lo que se esté mostrando.", guestsCount: "Compartido ahora",
      errorsTitle: "Errores", errorsText: "Problemas del servidor en los últimos días, sin nombres ni contenidos.", noErrors: "Sin errores.", cWhat: "Qué", cWhy: "Mensaje", cCount: "Número",
      reload: "Recargar",
    },
    fr: {
      title: "Gérer le serveur",
      intro: "Pour les personnes qui exploitent ce serveur. Connectez-vous avec l'accès à l'administration, pas avec votre compte Songvelope.",
      how: "Pas encore d'accès ? Linux : sudo songsetcentral admin VOTRE@MAIL. Docker : docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert VOTRE@MAIL MOTDEPASSE",
      privacy: "Vous trouvez ici des noms, des rôles et des chiffres, mais ni titres de morceaux, ni textes, ni dates ; pour un signalement, seulement le titre signalé. Les bibliothèques privées n'apparaissent que sous forme de nombre.",
      sections: { overview: "Aperçu", organizations: "Organisations", accounts: "Comptes", rules: "Règles", legal: "Aspects juridiques", reports: "Signalements", operation: "Fonctionnement" }, nav: "Sections",
      overview: "Aperçu", version: "Version", address: "Adresse", since: "En marche depuis", counts: "Contenu", songs: "Morceaux", todo: "Demande votre attention", todoNone: "Tout est en ordre", toOperation: "Vers Fonctionnement",
      disk: "Espace disque", database: "Base de données", files: "Partitions et fichiers", backups: "Sauvegardes", free: "Libre", unknown: "inconnu (conteneur)",
      check: "Vérification", checkText: "Vérifie l'adresse, https, le proxy, le temps réel, l'e-mail, les droits d'écriture, l'espace et l'heure, et dit ce qu'il faut faire.",
      startCheck: "Vérifier maintenant", realtime: "Temps réel dans le navigateur", realtimeOk: "Les modifications arrivent tout de suite dans ce navigateur.",
      realtimeBad: "La liaison ouverte n'arrive pas dans ce navigateur.", realtimeFix: "Le proxy retient les réponses. nginx : proxy_buffering off; et proxy_read_timeout 360s;",
      levels: { ok: "en ordre", hint: "remarque", warn: "avertissement", error: "erreur" },
      last: "Dernière sauvegarde", schedule: "Horaire", scheduleOff: "désactivé", keep: (cron, n) => `${cron} (les ${n} dernières sont conservées)`,
      second: "Deuxième copie", copyNone: "non configurée", copyOk: (d) => `dernière : ${d}`, copyBad: "échouée", copyWaits: "suit tout de suite", encrypted: "chiffrée",
      trial: "Restauration d'essai", trialNone: "aucune pour l'instant", none: "aucune pour l'instant",
      backupNow: "Sauvegarder maintenant", tryNow: "Essayer la restauration", all: (n) => `Toutes les sauvegardes (${n})`, cName: "Nom", cWhen: "Quand", cSize: "Taille",
      trialOk: (r) => `Réussi : ${r.counts.users} comptes, ${r.counts.songs} morceaux et ${r.counts.files} fichiers sont complets.`,
      mail: "E-mail", mailOff: "Aucune boîte mail n'est configurée. « Mot de passe oublié ? » et la confirmation des nouveaux comptes ne fonctionnent pas ainsi.", mailSent: "Dernier envoi", mailFailed: "Dernier échec", mailWaiting: "En attente d'un nouvel essai",
      mailTest: "M'envoyer un e-mail de test", mailTestOk: (m) => `Envoyé à ${m}. Regardez aussi dans le dossier des indésirables.`,
      mailText: "Avec cette boîte mail, le serveur envoie des liens pour confirmer les nouveaux comptes et pour les mots de passe oubliés, ainsi que des messages pour vous. Votre fournisseur de messagerie vous donne les informations ; certains exigent un mot de passe d'application.",
      mailBox: "Boîte mail", mailVia: (b) => `${b.from} via ${b.host}:${b.port}`, mailSet: "Configurer une boîte mail", mailChange: "Modifier la boîte mail",
      mailHost: "Serveur de messagerie (SMTP)", mailPort: "Port", mailPortHint: "Le plus souvent 587, chez certains fournisseurs 465.", mailUser: "Nom d'utilisateur", mailPass: "Mot de passe", mailPassKept: "Enregistré. Laissez vide pour le garder.", mailFrom: "Adresse de l'expéditeur",
      mailSave: "Envoyer un e-mail de test et enregistrer", mailSaveHint: (m) => `L'enregistrement n'a lieu que si l'e-mail de test à ${m} part.`, mailSaved: (m) => `Enregistré. L'e-mail de test à ${m} est en route.`,
      mailBad: (x) => `Non enregistré, l'e-mail de test n'est pas parti : ${x}. Le serveur de messagerie, le port, le nom d'utilisateur et le mot de passe sont-ils justes ? Certains fournisseurs exigent un mot de passe d'application, et l'expéditeur doit être l'adresse de la boîte.`,
      mailPlain: "Le mot de passe est conservé non chiffré dans la base de données et dans les sauvegardes. Prenez de préférence une boîte à part ou un mot de passe d'application.",
      mailRemove: "Retirer la boîte mail", mailRemoveAsk: "Retirer la boîte mail ? Plus aucun e-mail ne partira et les nouveaux comptes seront créés sans confirmation.",
      mailFixed: "La boîte mail se trouve dans la configuration du serveur (SSC_SMTP_HOST) et ne peut être modifiée que là.",
      confirmMail: "Confirmer les nouveaux comptes", confirmMailText: "Les nouvelles personnes reçoivent un lien par e-mail. Sur la page qui s'ouvre, elles lisent vos conditions d'utilisation et les acceptent ; c'est seulement ensuite qu'elles peuvent se connecter. Les comptes plus anciens ne sont pas concernés.",
      confirmMailModes: { auto: "Avec un lien dans un e-mail (recommandé)", off: "Sans e-mail" }, confirmMailOff: "Prend effet dès qu'une boîte mail est configurée. D'ici là, les nouvelles personnes donnent leur accord dans l'application.",
      confirmMailFixed: "Fixé par SSC_EMAIL_VERIFICATION dans la configuration.",
      own: "Bibliothèques privées", ownText: "Elles permettent à chaque personne de synchroniser ses propres morceaux entre ses appareils. Les autres ne les voient pas. Qui administre la base de données peut malgré tout, techniquement, regarder dedans.",
      ownWho: "Qui peut ?", ownModes: { off: "Personne", on: "Toute personne qui a un compte", organizations: "Chaque organisation décide" },
      ownOrgs: "Le réglage pour les organisations se trouve dans l'application et est désactivé au départ. Il suffit qu'une organisation l'autorise.",
      ownLimit: "Espace par personne (Mo)", ownSave: "Enregistrer",
      ownCount: "Contenu", ownCountText: (o) => `${o.count}, en tout ${size(o.usedBytes)}`,
      ownEnding: "Arrivent à leur fin", ownEndingText: "Plus personne ne les autorise. On peut encore les lire et les synchroniser pendant 30 jours au plus, puis elles sont supprimées ici.",
      ownDelete: "Supprimer maintenant", ownAsk: (n) => `Supprimer définitivement du serveur ${n} bibliothèques privées ? Ce qui est déjà synchronisé reste sur les appareils. Les anciennes sauvegardes les contiennent encore.`,
      ownWord: "SUPPRIMER", ownType: (w) => `Pour confirmer, saisissez ${w} :`,
      guests: "Chanter ensemble", guestsText: "Montre une setlist à des invités pendant quelques heures pour chanter avec vous, sans application et sans compte. Uniquement dans un cadre privé : les paroles sont le plus souvent protégées, et ce réglage ne donne à personne de droits sur elles.",
      guestsWho: "Qui peut partager ?", guestsModes: { off: "Personne", on: "Toutes les personnes qui planifient des setlists", organizations: "Chaque organisation décide" },
      guestsOrgs: "Le réglage pour les organisations se trouve dans l'application et est désactivé au départ. « Personne » met fin aussitôt aux partages en cours.", guestsCount: "Partagé en ce moment",
      errorsTitle: "Erreurs", errorsText: "Problèmes du serveur des derniers jours, sans noms ni contenus.", noErrors: "Aucune erreur.", cWhat: "Quoi", cWhy: "Message", cCount: "Nombre",
      reload: "Recharger",
    },
    it: {
      title: "Gestisci il server",
      intro: "Per chi gestisce questo server. Accedi con le credenziali di amministrazione, non con il tuo account Songvelope.",
      how: "Non hai ancora le credenziali? Linux: sudo songsetcentral admin TUA@MAIL. Docker: docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert TUA@MAIL PASSWORD",
      privacy: "Qui ci sono nomi, ruoli e numeri, ma nessun titolo di brano, testo o data; solo per una segnalazione il titolo segnalato. Le librerie private compaiono solo come numero.",
      sections: { overview: "Panoramica", organizations: "Organizzazioni", accounts: "Account", rules: "Regole", legal: "Aspetti legali", reports: "Segnalazioni", operation: "Funzionamento" }, nav: "Sezioni",
      overview: "Panoramica", version: "Versione", address: "Indirizzo", since: "In funzione dal", counts: "Contenuto", songs: "Brani", todo: "Richiede la tua attenzione", todoNone: "Tutto in ordine", toOperation: "Vai a Funzionamento",
      disk: "Spazio su disco", database: "Database", files: "Spartiti e file", backups: "Backup", free: "Libero", unknown: "sconosciuto (container)",
      check: "Controllo", checkText: "Controlla indirizzo, https, proxy, tempo reale, e-mail, permessi di scrittura, spazio e ora, e dice che cosa fare.",
      startCheck: "Controlla ora", realtime: "Tempo reale nel browser", realtimeOk: "Le modifiche arrivano subito in questo browser.",
      realtimeBad: "Il collegamento aperto non arriva in questo browser.", realtimeFix: "Il proxy trattiene le risposte. nginx: proxy_buffering off; e proxy_read_timeout 360s;",
      levels: { ok: "a posto", hint: "nota", warn: "avviso", error: "errore" },
      last: "Ultimo backup", schedule: "Orario", scheduleOff: "disattivato", keep: (cron, n) => `${cron} (restano gli ultimi ${n})`,
      second: "Seconda copia", copyNone: "non impostata", copyOk: (d) => `ultima: ${d}`, copyBad: "non riuscita", copyWaits: "segue tra poco", encrypted: "cifrata",
      trial: "Ripristino di prova", trialNone: "ancora nessuno", none: "ancora nessuno",
      backupNow: "Fai un backup ora", tryNow: "Prova il ripristino", all: (n) => `Tutti i backup (${n})`, cName: "Nome", cWhen: "Quando", cSize: "Dimensione",
      trialOk: (r) => `Riuscito: ${r.counts.users} account, ${r.counts.songs} brani e ${r.counts.files} file sono completi.`,
      mail: "E-mail", mailOff: "Non è impostata nessuna casella e-mail. Così «Password dimenticata?» e la conferma dei nuovi account non funzionano.", mailSent: "Ultimo invio", mailFailed: "Ultimo errore", mailWaiting: "In attesa di un nuovo tentativo",
      mailTest: "Inviami un'e-mail di prova", mailTestOk: (m) => `Inviata a ${m}. Guarda anche nella cartella spam.`,
      mailText: "Con questa casella il server invia link per confermare i nuovi account e per le password dimenticate, e avvisi per te. I dati te li dà il tuo fornitore di posta; alcuni richiedono una password per le app.",
      mailBox: "Casella e-mail", mailVia: (b) => `${b.from} tramite ${b.host}:${b.port}`, mailSet: "Imposta una casella", mailChange: "Cambia la casella",
      mailHost: "Server di posta (SMTP)", mailPort: "Porta", mailPortHint: "Di solito 587, con alcuni fornitori 465.", mailUser: "Nome utente", mailPass: "Password", mailPassKept: "Salvata. Lascia vuoto per mantenerla.", mailFrom: "Indirizzo del mittente",
      mailSave: "Invia e-mail di prova e salva", mailSaveHint: (m) => `Viene salvato solo se l'e-mail di prova a ${m} parte.`, mailSaved: (m) => `Salvato. L'e-mail di prova a ${m} è in viaggio.`,
      mailBad: (x) => `Non salvato, l'e-mail di prova non è partita: ${x}. Server di posta, porta, nome utente e password sono giusti? Alcuni fornitori richiedono una password per le app, e il mittente deve essere l'indirizzo della casella.`,
      mailPlain: "La password è conservata non cifrata nel database e nei backup. Meglio usare una casella a parte o una password per le app.",
      mailRemove: "Rimuovi la casella", mailRemoveAsk: "Rimuovere la casella? Poi non partono più e-mail e i nuovi account vengono creati senza conferma.",
      mailFixed: "La casella si trova nella configurazione del server (SSC_SMTP_HOST) e si può cambiare solo lì.",
      confirmMail: "Conferma dei nuovi account", confirmMailText: "Le nuove persone ricevono un link per e-mail. Nella pagina che si apre leggono le tue condizioni d'uso e le accettano; solo allora possono accedere. Gli account precedenti non sono interessati.",
      confirmMailModes: { auto: "Con un link in un'e-mail (consigliato)", off: "Senza e-mail" }, confirmMailOff: "Ha effetto appena è impostata una casella. Fino ad allora le nuove persone danno il consenso nell'app.",
      confirmMailFixed: "Stabilito da SSC_EMAIL_VERIFICATION nella configurazione.",
      own: "Librerie private", ownText: "Con queste ogni persona sincronizza i propri brani tra i suoi dispositivi. Gli altri non li vedono. Chi amministra il database può comunque, tecnicamente, guardarci dentro.",
      ownWho: "Chi può?", ownModes: { off: "Nessuno", on: "Chiunque abbia un account", organizations: "Ogni organizzazione decide" },
      ownOrgs: "L'opzione per le organizzazioni si trova nell'app ed è inizialmente disattivata. Basta che un'organizzazione lo consenta.",
      ownLimit: "Spazio per persona (MB)", ownSave: "Salva",
      ownCount: "Contenuto", ownCountText: (o) => `${o.count}, in tutto ${size(o.usedBytes)}`,
      ownEnding: "In scadenza", ownEndingText: "Nessuno le consente più. Si possono ancora leggere e sincronizzare sui dispositivi per 30 giorni al massimo, poi vengono eliminate qui.",
      ownDelete: "Elimina subito", ownAsk: (n) => `Eliminare subito e definitivamente dal server ${n} librerie private? Sui dispositivi resta ciò che è già sincronizzato. I backup più vecchi le contengono ancora.`,
      ownWord: "ELIMINA", ownType: (w) => `Per confermare scrivi ${w}:`,
      guests: "Cantare insieme", guestsText: "Mostra una scaletta agli ospiti per qualche ora, per cantare insieme senza app e senza account. Solo in ambito privato: i testi sono per lo più protetti, e questa opzione non dà a nessuno diritti su di essi.",
      guestsWho: "Chi può condividere?", guestsModes: { off: "Nessuno", on: "Chi pianifica le scalette", organizations: "Ogni organizzazione decide" },
      guestsOrgs: "L'opzione per le organizzazioni si trova nell'app ed è inizialmente disattivata. «Nessuno» termina subito le condivisioni in corso.", guestsCount: "Condivise ora",
      errorsTitle: "Errori", errorsText: "Problemi del server degli ultimi giorni, senza nomi né contenuti.", noErrors: "Nessun errore.", cWhat: "Che cosa", cWhy: "Messaggio", cCount: "Numero",
      reload: "Ricarica",
    },
  };

  const badge = (level, text) => h(`span.state.${level === "hint" ? "warn" : level}`, {}, text || t().levels[level]);
  const post = (name, more) => me.api("POST", `/api/ssc/operator/${name}`, { lang: SSC.lang, ...more });
  const SECTIONS = ["overview", "organizations", "accounts", "rules", "legal", "reports", "operation"];
  const here = () => {
    const [section, id] = location.hash.replace(/^#/, "").split("/");
    return [SECTIONS.includes(section) ? section : SECTIONS[0], id];
  };
  const go = (to) => { location.hash = `#${to}`; };
  window.addEventListener("hashchange", async () => { await SSC.refresh(); scrollTo(0, 0); });
  const facts = (pairs) => h("dl", {}, pairs.filter(Boolean).map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]).flat());

  const manage = MANAGE.views({ me, post, badge, facts, go });
  const law = LEGAL.views({ me, post, badge, facts });

  async function draw(main) {
    if (!me.user) {
      main.replaceChildren(signInForm(me, {
        title: t().title, intro: t().intro, extra: [h("p.note", {}, t().how), h("p.note", {}, t().privacy)],
      }, () => SSC.refresh()));
      return;
    }
    const [section, id] = here();
    const body = h("div", {});
    main.replaceChildren(
      h("div.who", {}, h("h1", {}, t().title), h("div.row", {},
        h("button.small.secondary", { type: "button", onclick: () => SSC.refresh() }, t().reload),
        h("button.small.secondary", { type: "button", onclick: () => { me.signOut(); SSC.refresh(); } }, t().signOut))),
      h("nav.sections", { "aria-label": t().nav }, SECTIONS.map((x) =>
        h("a", { href: `#${x}`, "aria-current": x === section ? "page" : undefined }, t().sections[x]))),
      body);
    main.querySelector("nav [aria-current]").scrollIntoView({ block: "nearest", inline: "center" });
    // Filled in one go; what another click has replaced meanwhile is dropped.
    const parts = h("div", {});
    try {
      if (section === "organizations") await (id ? manage.organization(parts, id) : manage.organizations(parts));
      else if (section === "accounts") await manage.accounts(parts);
      else if (section === "reports") await law.reports(parts);
      else {
        const s = await me.api("GET", "/api/ssc/operator/status");
        if (section === "rules") parts.append(manage.copies(s.copies), own(s.privateLibraries), guests(s.guestSets), manage.signUp(s.registration), confirmation(s.mail));
        else if (section === "legal") await law.legal(parts, s.legal);
        else if (section === "operation") parts.append(check(), backups(s.backups), disk(s.disk), mail(s.mail), errors(s.errors));
        else parts.append(...overview(s));
      }
      body.replaceChildren(...parts.childNodes);
    } catch (error) {
      if (error.code === "session") return SSC.refresh();
      body.replaceChildren(h("p.error", { role: "alert" }, SSC.explain(error)),
        h("button.small", { type: "button", onclick: () => SSC.refresh() }, t().retry));
    }
  }

  /// The numbers, and what needs somebody, with the way there.
  function overview(s) {
    const link = (to, text) => h("a", { href: `#${to}` }, text);
    const last = s.backups.list[0];
    const todo = [
      s.openReports > 0 && [t().reportsTodo(s.openReports), link("reports", t().reports)],
      s.legal.missing.length > 0 && [t().legalTodo(s.legal.missing.map((k) => t().kinds2[k])), link("legal", t().legal)],
      !s.backups.cron && [t().scheduleOff, t().backups],
      last ? Date.now() - last.at > 2 * 86400000 && [date(last.at, true), t().last] : [t().none, t().last],
      s.backups.copy && s.backups.copy.ok === false && !s.backups.copy.pending && [t().copyBad, t().second],
      s.backups.trial && !s.backups.trial.ok && [t().levels.error, t().trial],
      !s.mail.enabled && [t().mailOff, t().mail],
      s.mail.error && [t().mailFailed, t().mail],
      s.errors.length > 0 && [String(s.errors.length), t().errorsTitle],
    ].filter(Boolean);
    const tile = (n, text, to) => h("a.tile", { href: `#${to}` }, h("strong", {}, String(n)), h("span", {}, text));
    return [
      h("div.tiles", {}, tile(s.counts.organizations, t().sections.organizations, "organizations"), tile(s.counts.groups, t().cGroups, "organizations"),
        tile(s.counts.accounts, t().sections.accounts, "accounts"), tile(s.privateLibraries ? s.privateLibraries.count : 0, t().own, "rules")),
      h("section", {}, h("h2", {}, t().todo), todo.length === 0 ? h("p", {}, badge("ok", t().todoNone))
        : h("ul.checks", {}, todo.map(([what, where]) => h("li", {}, h("strong", {}, where), h("p", {}, what))), h("p", {}, link("operation", t().toOperation)))),
      h("section", {}, h("h2", {}, t().overview), facts([
        [t().version, s.version], [t().address, s.address], s.started && [t().since, date(s.started, true)], [t().songs, String(s.counts.songs)],
        [t().free, s.disk.free === null ? t().unknown : size(s.disk.free)], [t().last, last ? date(last.at, true) : t().none],
      ])),
      h("p.note", {}, t().privacy),
    ];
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
      [t().schedule, b.cron ? t().keep(b.cron, b.keep) : badge("warn", t().scheduleOff)], [t().second, copy], [t().trial, trial],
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
    const { box } = m;
    const result = h("p", { role: "status" });
    const say = (ok, text) => { result.className = ok ? "message" : "error"; result.textContent = text; };
    const to = me.user.email;
    const host = SSC.field(t().mailHost, { value: box.host, autocomplete: "off", spellcheck: "false", placeholder: "smtp.example.org" });
    const port = SSC.field(t().mailPort, { type: "number", min: "1", max: "65535", value: String(box.port) }, t().mailPortHint);
    const user = SSC.field(t().mailUser, { value: box.username, autocomplete: "off", spellcheck: "false" });
    const pass = SSC.field(t().mailPass, { type: "password", autocomplete: "new-password" }, box.hasPassword ? t().mailPassKept : undefined);
    const from = SSC.field(t().mailFrom, { type: "email", value: box.from, autocomplete: "off" });
    const form = box.fixed ? h("p.note", {}, t().mailFixed) : h("details", { open: !m.enabled },
      h("summary", {}, m.enabled ? t().mailChange : t().mailSet),
      host.node, port.node, user.node, pass.node, from.node,
      !box.encrypted && h("p.note", {}, t().mailPlain), h("p.note", {}, t().mailSaveHint(to)),
      h("div.row", {}, action(t().mailSave, async () => {
        const r = await post("mail-settings", {
          host: host.input.value, port: port.input.value, username: user.input.value, password: pass.input.value, from: from.input.value,
        });
        if (!r.ok) return say(false, t().mailBad(r.error));
        say(true, t().mailSaved(to));
        const line = result.textContent;
        await SSC.refresh();
        const place = document.getElementById("mail-result");
        if (place) { place.className = "message"; place.textContent = line; }
      }), m.enabled && action(t().mailRemove, async () => {
        if (!confirm(t().mailRemoveAsk)) return;
        await post("mail-settings", { enabled: false });
        await SSC.refresh();
      }, "danger")));
    result.id = "mail-result";
    return h("section", {}, h("h2", {}, t().mail), h("p.note", {}, t().mailText),
      m.enabled ? facts([
        [t().mailBox, t().mailVia(box)],
        [t().mailSent, m.sentAt ? date(m.sentAt, true) : "–"],
        m.error && [t().mailFailed, [badge("error"), " ", date(m.failedAt, true), h("p.error", {}, m.error)]],
        m.waiting > 0 && [t().mailWaiting, String(m.waiting)],
      ]) : h("p", {}, badge("warn"), " ", t().mailOff),
      m.enabled && action(t().mailTest, async () => {
        const r = await post("test-mail");
        say(r.ok, r.ok ? t().mailTestOk(to) : r.error);
      }), form, result);
  }

  /// Whether new people open a link in a mail before they can sign in.
  function confirmation(m) {
    const { confirm: now } = m.box;
    const mode = h("select", { id: "confirm-mode", disabled: now.fixed }, ["auto", "off"].map((x) => h("option", { value: x }, t().confirmMailModes[x])));
    mode.value = now.mode === "off" ? "off" : "auto";
    return h("section", {}, h("h2", {}, t().confirmMail), h("p.note", {}, t().confirmMailText),
      h("label", { for: "confirm-mode" }, t().confirmMail), mode,
      now.fixed ? h("p.note", {}, t().confirmMailFixed) : h("div.row", {}, action(t().ownSave, async () => {
        await post("email-confirmation", { mode: mode.value });
        await SSC.refresh();
      })),
      now.mode !== "off" && !now.active && h("p.message", {}, t().confirmMailOff));
  }

  function errors(list) {
    return h("section", {}, h("h2", {}, t().errorsTitle), h("p.note", {}, t().errorsText),
      list.length === 0 ? h("p", {}, badge("ok", t().noErrors))
        : table(t().errorsTitle, [t().cWhen, t().cWhat, t().cWhy, { text: t().cCount, number: true }], list.map((x) => [date(x.at, true), x.what, x.why, x.count])));
  }

  const ERRORS = {
    de: {
      invalid_host: "Das ist kein Name eines Mailservers, zum Beispiel smtp.example.org.", invalid_port: "Der Port ist eine Zahl, meist 587 oder 465.",
      invalid_username: "Der Benutzername enthält unerlaubte Zeichen.", invalid_password: "Das Passwort enthält unerlaubte Zeichen.",
      invalid_from: "Trage die Absenderadresse ein.", password_needed: "Gib das Passwort des Postfachs ein.", set_by_environment: "Das steht in der Konfiguration und lässt sich nur dort ändern.",
    },
    en: {
      invalid_host: "This is not the name of a mail server, for example smtp.example.org.", invalid_port: "The port is a number, mostly 587 or 465.",
      invalid_username: "The user name contains characters that are not allowed.", invalid_password: "The password contains characters that are not allowed.",
      invalid_from: "Enter the sender address.", password_needed: "Enter the password of the mailbox.", set_by_environment: "This is in the configuration and can only be changed there.",
    },
    es: {
      invalid_host: "No es el nombre de un servidor de correo, por ejemplo smtp.example.org.", invalid_port: "El puerto es un número, casi siempre 587 o 465.",
      invalid_username: "El usuario contiene caracteres no permitidos.", invalid_password: "La contraseña contiene caracteres no permitidos.",
      invalid_from: "Escribe la dirección del remitente.", password_needed: "Escribe la contraseña del buzón.", set_by_environment: "Está en la configuración y solo se puede cambiar allí.",
    },
    fr: {
      invalid_host: "Ce n'est pas le nom d'un serveur de messagerie, par exemple smtp.example.org.", invalid_port: "Le port est un nombre, le plus souvent 587 ou 465.",
      invalid_username: "Le nom d'utilisateur contient des caractères non autorisés.", invalid_password: "Le mot de passe contient des caractères non autorisés.",
      invalid_from: "Saisissez l'adresse de l'expéditeur.", password_needed: "Saisissez le mot de passe de la boîte mail.", set_by_environment: "Cela se trouve dans la configuration et ne peut être modifié que là.",
    },
    it: {
      invalid_host: "Questo non è il nome di un server di posta, per esempio smtp.example.org.", invalid_port: "La porta è un numero, di solito 587 o 465.",
      invalid_username: "Il nome utente contiene caratteri non consentiti.", invalid_password: "La password contiene caratteri non consentiti.",
      invalid_from: "Inserisci l'indirizzo del mittente.", password_needed: "Inserisci la password della casella.", set_by_environment: "Si trova nella configurazione e si può cambiare solo lì.",
    },
  };
  for (const lang of Object.keys(TEXTS)) {
    // Errors of all parts together.
    TEXTS[lang] = { ...TEXTS[lang], ...MANAGE.TEXTS[lang], ...LEGAL.TEXTS[lang], errors: { ...MANAGE.TEXTS[lang].errors, ...LEGAL.TEXTS[lang].errors, ...ERRORS[lang] } };
  }
  SSC.start(TEXTS, draw);
})();
