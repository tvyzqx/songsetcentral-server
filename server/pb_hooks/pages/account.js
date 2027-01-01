"use strict";
(() => {
  const { h, t, field, action, signInForm, table, date, size, copyButton } = SSC;
  const me = SSC.session("users");

  const KINDS = {
    de: { songs: "Stück", setlists: "Setliste", attachments: "Datei", song_versions: "Fassung", events: "Termin", rehearsals: "Probe", polls: "Umfrage", posts: "Beitrag", song_media: "Aufnahme oder Link", bands: "Gruppe", organizations: "Organisation" },
    en: { songs: "song", setlists: "set", attachments: "file", song_versions: "version", events: "date", rehearsals: "rehearsal", polls: "poll", posts: "post", song_media: "recording or link", bands: "group", organizations: "organization" },
    es: { songs: "canción", setlists: "setlist", attachments: "archivo", song_versions: "versión", events: "fecha", rehearsals: "ensayo", polls: "encuesta", posts: "aviso", song_media: "grabación o enlace", bands: "grupo", organizations: "organización" },
    fr: { songs: "morceau", setlists: "setlist", attachments: "fichier", song_versions: "version", events: "date", rehearsals: "répétition", polls: "sondage", posts: "annonce", song_media: "enregistrement ou lien", bands: "groupe", organizations: "organisation" },
    it: { songs: "brano", setlists: "scaletta", attachments: "file", song_versions: "versione", events: "data", rehearsals: "prova", polls: "sondaggio", posts: "avviso", song_media: "registrazione o link", bands: "gruppo", organizations: "organizzazione" },
  };
  const ROLES = {
    de: { admin: "Leitung", librarian: "Bibliothek", planner: "Planung", member: "Mitglied" },
    en: { admin: "leader", librarian: "librarian", planner: "planner", member: "member" },
    es: { admin: "responsable", librarian: "biblioteca", planner: "planificación", member: "miembro" },
    fr: { admin: "responsable", librarian: "bibliothèque", planner: "planification", member: "membre" },
    it: { admin: "responsabile", librarian: "libreria", planner: "pianificazione", member: "membro" },
  };
  const ORG_ROLES = {
    de: { ...ROLES.de, admin: "Admin" }, en: { ...ROLES.en, admin: "admin" }, es: { ...ROLES.es, admin: "administración" },
    fr: { ...ROLES.fr, admin: "administration" }, it: { ...ROLES.it, admin: "amministrazione" },
  };

  const TEXTS = {
    de: {
      title: "Dein Konto",
      intro: "Melde dich mit deinem Songvelope-Konto an. Hier änderst du dein Passwort, lädst deine Daten herunter und verwaltest Gruppen, die du leitest.",
      forgot: "Passwort vergessen? In der App bei der Anmeldung findest du „Passwort vergessen“.",
      hello: (name) => `Hallo ${name}`,
      name: "Name",
      passwordTitle: "Passwort ändern", oldPassword: "Bisheriges Passwort", newPassword: "Neues Passwort", repeat: "Neues Passwort wiederholen",
      passwordHint: "Mindestens 8 Zeichen.", savePassword: "Passwort ändern",
      passwordDone: "Dein Passwort ist geändert. Alle anderen Geräte sind abgemeldet; melde dich dort neu an.",
      everywhereTitle: "Überall abmelden",
      everywhereText: "Handy verloren oder an einem fremden Gerät angemeldet? Danach muss sich jedes Gerät neu anmelden, auch dieses. Noten, die ein Gerät schon geladen hat, bleiben dort.",
      everywhere: "Überall abmelden", everywhereDone: "Alle Geräte sind abgemeldet.",
      dataTitle: "Deine Daten",
      dataText: "Eine ZIP-Datei mit allem, was diese Zentrale über dich weiß: Konto, Gruppen, Antworten, Notizen und deine eigenen PDF-Dateien. Noten und Texte der Gruppe sind nur als Liste dabei.",
      download: "Daten herunterladen", collecting: (i, n) => `Datei ${i} von ${n} …`,
      files: ["LIESMICH.txt", "daten.json", "dateien"],
      readme: "Deine Daten von Songvelope\n\ndaten.json   alles, was die Zentrale über dich gespeichert hat, als Text\ndateien/     deine eigenen PDF-Dateien\n\naccount: dein Konto. organizations, groups: wo du Mitglied bist, mit Rolle.\nrecords: was nur dir gehört (Notizen, Antworten, Einstellungen).\ncontributions: was du für die Gruppen angelegt oder zuletzt geändert hast, nur mit Titel.\n",
      orgTitle: (name) => `Verwaltung: ${name}`,
      groupTitle: (name) => `Gruppe: ${name}`,
      invites: "Einladungen", noInvites: "Es gibt noch keine Einladung.",
      newInvite: "Neue Einladung", inviteGroup: "In welche Gruppe?", orgOnly: "Nur in die Organisation, noch in keine Gruppe",
      days: "Gültig wie viele Tage?", daysHint: "1 bis 90.", maxUses: "Für wie viele Personen?", maxUsesHint: "Leer lassen für beliebig viele.",
      create: "Link erstellen", showLink: "Link zeigen", revoke: "Widerrufen", inviteReady: "Schicke diesen Link oder zeige den QR-Code:", qr: "QR-Code mit dem Einladungslink",
      cGroup: "Gruppe", cUntil: "Gültig bis", cUsed: "Benutzt", cState: "Stand", cAction: "Aktion",
      usesOf: (n, max) => (max ? `${n} von ${max}` : `${n}`),
      states: { valid: "gültig", expired: "abgelaufen", revoked: "widerrufen", used: "aufgebraucht" },
      older: (n) => `Beendete Einladungen (${n})`,
      log: "Protokoll", logText: "Wer hat Rollen geändert, eingeladen, entfernt oder gelöscht? Ältere Einträge löscht die Zentrale von selbst.",
      noLog: "Noch keine Einträge.", cWhen: "Wann", cWho: "Wer", cWhat: "Was",
      somebody: "Gelöschtes Konto", operator: "Betreiber der Zentrale",
      storage: "Speicher", storageOf: (used, limit) => (limit ? `${used} von ${limit} belegt` : `${used} belegt, ohne Grenze`),
      cSongs: "Stücke", cFiles: "Dateien", allGroups: "Für alle Gruppen", noGroup: "In keiner Gruppe", personal: "Eigene PDFs der Mitglieder", trash: "Papierkorb",
      storageNote: "Ein Stück, das zwei Gruppen haben, zählt bei beiden.",
      keys: "Zugang für die eigene Webseite",
      keysText: "Mit einem Schlüssel kann eure Webseite die nächsten Termine, Setlisten oder Songtitel anzeigen. Texte, Noten, Notizen und Namen von Personen gibt sie nie heraus.",
      keysOff: "Ausgeschaltet. Kein Schlüssel funktioniert.", keysOn: "Eingeschaltet.", turnOn: "Einschalten", turnOff: "Ausschalten",
      keysAskAdmin: "Ein Admin der Organisation muss das zuerst einschalten.",
      newKey: "Neuer Schlüssel", keyName: "Wofür?", keyNameHint: "Zum Beispiel „Webseite des Chors“.", keyScopes: "Was darf er zeigen?",
      scopes: { events: "Termine", setlists: "Setlisten mit Songtiteln", songs: "alle Songtitel" },
      keyDays: "Gültig wie viele Tage?", keyDaysHint: "1 bis 730.", createKey: "Schlüssel erstellen",
      keyReady: "Dein Schlüssel. Er wird nur dieses eine Mal gezeigt:",
      keyUse: (path) => `Adresse: ${path}. Der Schlüssel gehört in die Kopfzeile X-SSC-Key.`,
      cName: "Name", cShows: "Zeigt", cLastUsed: "Zuletzt benutzt", noKeys: "Es gibt noch keinen Schlüssel.",
      errors: {
        validation_values_mismatch: "Die beiden neuen Passwörter sind verschieden.", short: "Das neue Passwort braucht mindestens 8 Zeichen.",
        validation_invalid_old_password: "Das bisherige Passwort stimmt nicht.", number: "Diese Zahl geht nicht.",
        invalid_days: "Diese Zahl von Tagen geht nicht.", invalid_max_uses: "Trage eine Zahl von 1 bis 1000 ein oder lasse das Feld leer.",
        invalid_scopes: "Wähle mindestens eines aus.", validation_required: "Gib einen Namen ein.", too_many_keys: "Mehr als 20 Schlüssel je Gruppe gehen nicht.",
        not_stored: "Dieser Link lässt sich nicht mehr zeigen. Erstelle einen neuen.",
      },
      act: (e, d) => ({
        role_changed: `Rolle von ${e.person_name || "jemandem"} geändert: ${role(d, d.from)} → ${role(d, d.to)}`,
        member_added: `${e.person_name || "Jemand"} hinzugefügt (${role(d, d.role)})`,
        member_removed: `${e.person_name || "Jemand"} entfernt`,
        member_left: d.scope === "group" ? "Gruppe verlassen" : "Organisation verlassen",
        member_joined: "mit einer Einladung beigetreten",
        invite_created: `Einladung erstellt: ${d.days} Tage, ${d.max_uses ? `für ${d.max_uses} Personen` : "beliebig viele Personen"}`,
        invite_revoked: `Einladung widerrufen (${d.uses || 0} mal benutzt)`,
        deleted: `${kind(d)} „${d.title}“ gelöscht`, restored: `${kind(d)} „${d.title}“ wiederhergestellt`, purged: `${kind(d)} „${d.title}“ endgültig gelöscht`,
        rule_changed: `Regel „${{ copies: "Songs kopieren", private_libraries: "Private Bibliotheken", guest_sets: "Gemeinsam singen", storage_limit_mb: "Speichergrenze" }[d.rule] || d.rule}“ geändert`,
        group_created: "Gruppe angelegt", renamed: `${kind(d)} umbenannt: „${d.from}“ → „${d.to}“`,
        read_keys_on: "Zugang für Webseiten eingeschaltet", read_keys_off: "Zugang für Webseiten ausgeschaltet",
        read_key_created: `Schlüssel „${d.title}“ erstellt`, read_key_revoked: `Schlüssel „${d.title}“ widerrufen`,
        account_deleted: "Konto gelöscht", exported: "Organisation exportiert", imported: "Organisation von einer anderen Zentrale übernommen",
      })[e.action] || e.action,
    },
    en: {
      title: "Your account",
      intro: "Sign in with your Songvelope account. Here you change your password, download your data and manage groups you lead.",
      forgot: "Forgot your password? The app offers “Forgot password” where you sign in.",
      hello: (name) => `Hello ${name}`,
      name: "Name",
      passwordTitle: "Change password", oldPassword: "Current password", newPassword: "New password", repeat: "Repeat new password",
      passwordHint: "At least 8 characters.", savePassword: "Change password",
      passwordDone: "Your password is changed. All other devices are signed out; sign in there again.",
      everywhereTitle: "Sign out everywhere",
      everywhereText: "Lost your phone, or signed in on somebody else's device? Every device has to sign in again afterwards, this one too. Scores a device has already loaded stay there.",
      everywhere: "Sign out everywhere", everywhereDone: "All devices are signed out.",
      dataTitle: "Your data",
      dataText: "A ZIP file with everything this server knows about you: account, groups, replies, notes and your own PDF files. Scores and texts of the group are only listed.",
      download: "Download data", collecting: (i, n) => `File ${i} of ${n} …`,
      files: ["README.txt", "data.json", "files"],
      readme: "Your data from Songvelope\n\ndata.json    everything the server has stored about you, as text\nfiles/       your own PDF files\n\naccount: your account. organizations, groups: where you are a member, with your role.\nrecords: what belongs to you alone (notes, replies, settings).\ncontributions: what you created or last changed for your groups, by title only.\n",
      orgTitle: (name) => `Administration: ${name}`,
      groupTitle: (name) => `Group: ${name}`,
      invites: "Invitations", noInvites: "There is no invitation yet.",
      newInvite: "New invitation", inviteGroup: "Into which group?", orgOnly: "Only into the organization, no group yet",
      days: "Valid for how many days?", daysHint: "1 to 90.", maxUses: "For how many people?", maxUsesHint: "Leave empty for any number.",
      create: "Create link", showLink: "Show link", revoke: "Revoke", inviteReady: "Send this link or show the QR code:", qr: "QR code with the invitation link",
      cGroup: "Group", cUntil: "Valid until", cUsed: "Used", cState: "State", cAction: "Action",
      usesOf: (n, max) => (max ? `${n} of ${max}` : `${n}`),
      states: { valid: "valid", expired: "expired", revoked: "revoked", used: "used up" },
      older: (n) => `Ended invitations (${n})`,
      log: "Log", logText: "Who changed roles, invited, removed or deleted? The server deletes older entries by itself.",
      noLog: "No entries yet.", cWhen: "When", cWho: "Who", cWhat: "What",
      somebody: "Deleted account", operator: "Operator of the server",
      storage: "Storage", storageOf: (used, limit) => (limit ? `${used} of ${limit} used` : `${used} used, no limit`),
      cSongs: "Songs", cFiles: "Files", allGroups: "For all groups", noGroup: "In no group", personal: "Members' own PDFs", trash: "Trash",
      storageNote: "A song that two groups have counts for both.",
      keys: "Access for your own website",
      keysText: "With a key your website can show the next dates, sets or song titles. It never gives out texts, scores, notes or names of people.",
      keysOff: "Turned off. No key works.", keysOn: "Turned on.", turnOn: "Turn on", turnOff: "Turn off",
      keysAskAdmin: "An admin of the organization has to turn this on first.",
      newKey: "New key", keyName: "What for?", keyNameHint: "For example “The choir's website”.", keyScopes: "What may it show?",
      scopes: { events: "dates", setlists: "sets with song titles", songs: "all song titles" },
      keyDays: "Valid for how many days?", keyDaysHint: "1 to 730.", createKey: "Create key",
      keyReady: "Your key. It is shown only this once:",
      keyUse: (path) => `Address: ${path}. The key goes into the header X-SSC-Key.`,
      cName: "Name", cShows: "Shows", cLastUsed: "Last used", noKeys: "There is no key yet.",
      errors: {
        validation_values_mismatch: "The two new passwords differ.", short: "The new password needs at least 8 characters.",
        validation_invalid_old_password: "The current password is wrong.", number: "This number does not work.",
        invalid_days: "This number of days does not work.", invalid_max_uses: "Enter a number from 1 to 1000 or leave the field empty.",
        invalid_scopes: "Choose at least one.", validation_required: "Enter a name.", too_many_keys: "There can be at most 20 keys per group.",
        not_stored: "This link cannot be shown any more. Create a new one.",
      },
      act: (e, d) => ({
        role_changed: `changed the role of ${e.person_name || "somebody"}: ${role(d, d.from)} → ${role(d, d.to)}`,
        member_added: `added ${e.person_name || "somebody"} (${role(d, d.role)})`,
        member_removed: `removed ${e.person_name || "somebody"}`,
        member_left: d.scope === "group" ? "left the group" : "left the organization",
        member_joined: "joined with an invitation",
        invite_created: `created an invitation: ${d.days} days, ${d.max_uses ? `for ${d.max_uses} people` : "any number of people"}`,
        invite_revoked: `revoked an invitation (used ${d.uses || 0} times)`,
        deleted: `deleted ${kind(d)} “${d.title}”`, restored: `restored ${kind(d)} “${d.title}”`, purged: `deleted ${kind(d)} “${d.title}” for good`,
        rule_changed: `changed the rule “${{ copies: "copying songs", private_libraries: "private libraries", guest_sets: "sing together", storage_limit_mb: "space limit" }[d.rule] || d.rule}”`,
        group_created: "created the group", renamed: `renamed ${kind(d)} “${d.from}” to “${d.to}”`,
        read_keys_on: "turned on access for websites", read_keys_off: "turned off access for websites",
        read_key_created: `created key “${d.title}”`, read_key_revoked: `revoked key “${d.title}”`,
        account_deleted: "deleted their account", exported: "exported the organization", imported: "took over the organization from another server",
      })[e.action] || e.action,
    },
    es: {
      title: "Tu cuenta",
      intro: "Inicia sesión con tu cuenta de Songvelope. Aquí cambias la contraseña, descargas tus datos y administras los grupos de los que eres responsable.",
      forgot: "¿Has olvidado la contraseña? En la aplicación, al iniciar sesión, encontrarás «¿Has olvidado la contraseña?».",
      hello: (name) => `Hola, ${name}`,
      name: "Nombre",
      passwordTitle: "Cambiar la contraseña", oldPassword: "Contraseña actual", newPassword: "Nueva contraseña", repeat: "Repetir la nueva contraseña",
      passwordHint: "Al menos 8 caracteres.", savePassword: "Cambiar la contraseña",
      passwordDone: "Tu contraseña ha cambiado. Se ha cerrado la sesión en todos los demás dispositivos; vuelve a iniciarla en ellos.",
      everywhereTitle: "Cerrar sesión en todas partes",
      everywhereText: "¿Has perdido el móvil o has iniciado sesión en un dispositivo ajeno? Después habrá que volver a iniciar sesión en todos los dispositivos, también en este. Las partituras que un dispositivo ya ha descargado se quedan en él.",
      everywhere: "Cerrar sesión en todas partes", everywhereDone: "Se ha cerrado la sesión en todos los dispositivos.",
      dataTitle: "Tus datos",
      dataText: "Un archivo ZIP con todo lo que este servidor sabe de ti: cuenta, grupos, respuestas, notas y tus propios archivos PDF. Las partituras y los textos del grupo solo aparecen como lista.",
      download: "Descargar los datos", collecting: (i, n) => `Archivo ${i} de ${n} …`,
      files: ["LEEME.txt", "datos.json", "archivos"],
      readme: "Tus datos de Songvelope\n\ndatos.json   todo lo que el servidor ha guardado sobre ti, como texto\narchivos/    tus propios archivos PDF\n\naccount: tu cuenta. organizations, groups: dónde eres miembro, con tu función.\nrecords: lo que es solo tuyo (notas, respuestas, ajustes).\ncontributions: lo que has creado o cambiado por última vez para los grupos, solo con el título.\n",
      orgTitle: (name) => `Administración: ${name}`,
      groupTitle: (name) => `Grupo: ${name}`,
      invites: "Invitaciones", noInvites: "Aún no hay ninguna invitación.",
      newInvite: "Nueva invitación", inviteGroup: "¿A qué grupo?", orgOnly: "Solo a la organización, todavía a ningún grupo",
      days: "¿Cuántos días vale?", daysHint: "De 1 a 90.", maxUses: "¿Para cuántas personas?", maxUsesHint: "Déjalo vacío para no poner límite.",
      create: "Crear enlace", showLink: "Mostrar enlace", revoke: "Revocar", inviteReady: "Envía este enlace o muestra el código QR:", qr: "Código QR con el enlace de invitación",
      cGroup: "Grupo", cUntil: "Válida hasta", cUsed: "Usada", cState: "Estado", cAction: "Acción",
      usesOf: (n, max) => (max ? `${n} de ${max}` : `${n}`),
      states: { valid: "válida", expired: "caducada", revoked: "revocada", used: "agotada" },
      older: (n) => `Invitaciones terminadas (${n})`,
      log: "Registro", logText: "¿Quién ha cambiado funciones, invitado, quitado o eliminado? El servidor borra por sí solo las entradas antiguas.",
      noLog: "Aún no hay entradas.", cWhen: "Cuándo", cWho: "Quién", cWhat: "Qué",
      somebody: "Cuenta eliminada", operator: "Operador del servidor",
      storage: "Espacio", storageOf: (used, limit) => (limit ? `${used} de ${limit} ocupados` : `${used} ocupados, sin límite`),
      cSongs: "Canciones", cFiles: "Archivos", allGroups: "Para todos los grupos", noGroup: "En ningún grupo", personal: "PDF propios de los miembros", trash: "Papelera",
      storageNote: "Una canción que está en dos grupos cuenta en los dos.",
      keys: "Acceso para la página web del grupo",
      keysText: "Con una clave, la página web del grupo puede mostrar las próximas fechas, setlists o títulos de canciones. Nunca entrega letras, partituras, notas ni nombres de personas.",
      keysOff: "Desactivado. Ninguna clave funciona.", keysOn: "Activado.", turnOn: "Activar", turnOff: "Desactivar",
      keysAskAdmin: "Primero tiene que activarlo la administración de la organización.",
      newKey: "Nueva clave", keyName: "¿Para qué?", keyNameHint: "Por ejemplo «Página web del coro».", keyScopes: "¿Qué puede mostrar?",
      scopes: { events: "fechas", setlists: "setlists con títulos de canciones", songs: "todos los títulos de canciones" },
      keyDays: "¿Cuántos días vale?", keyDaysHint: "De 1 a 730.", createKey: "Crear clave",
      keyReady: "Tu clave. Solo se muestra esta única vez:",
      keyUse: (path) => `Dirección: ${path}. La clave va en la cabecera X-SSC-Key.`,
      cName: "Nombre", cShows: "Muestra", cLastUsed: "Último uso", noKeys: "Aún no hay ninguna clave.",
      errors: {
        validation_values_mismatch: "Las dos contraseñas nuevas son distintas.", short: "La nueva contraseña necesita al menos 8 caracteres.",
        validation_invalid_old_password: "La contraseña actual no es correcta.", number: "Este número no vale.",
        invalid_days: "Este número de días no vale.", invalid_max_uses: "Escribe un número de 1 a 1000 o deja el campo vacío.",
        invalid_scopes: "Elige al menos una opción.", validation_required: "Escribe un nombre.", too_many_keys: "No puede haber más de 20 claves por grupo.",
        not_stored: "Este enlace ya no se puede mostrar. Crea uno nuevo.",
      },
      act: (e, d) => ({
        role_changed: `Función cambiada, ${e.person_name || "alguien"}: ${role(d, d.from)} → ${role(d, d.to)}`,
        member_added: `Añadido: ${e.person_name || "alguien"} (${role(d, d.role)})`,
        member_removed: `Quitado: ${e.person_name || "alguien"}`,
        member_left: d.scope === "group" ? "Ha dejado el grupo" : "Ha dejado la organización",
        member_joined: "Ha entrado con una invitación",
        invite_created: `Invitación creada: ${d.days} días, ${d.max_uses ? `para ${d.max_uses} personas` : "sin límite de personas"}`,
        invite_revoked: `Invitación revocada (usos: ${d.uses || 0})`,
        deleted: `Eliminado: ${kind(d)} «${d.title}»`, restored: `Restaurado: ${kind(d)} «${d.title}»`, purged: `Eliminado para siempre: ${kind(d)} «${d.title}»`,
        rule_changed: `Regla cambiada: «${{ copies: "Copiar canciones", private_libraries: "Bibliotecas privadas", guest_sets: "Cantar juntos", storage_limit_mb: "Límite de espacio" }[d.rule] || d.rule}»`,
        group_created: "Grupo creado", renamed: `Nombre cambiado, ${kind(d)}: «${d.from}» → «${d.to}»`,
        read_keys_on: "Acceso para páginas web activado", read_keys_off: "Acceso para páginas web desactivado",
        read_key_created: `Clave «${d.title}» creada`, read_key_revoked: `Clave «${d.title}» revocada`,
        account_deleted: "Cuenta eliminada", exported: "Organización exportada", imported: "Organización traída de otro servidor",
      })[e.action] || e.action,
    },
    fr: {
      title: "Votre compte",
      intro: "Connectez-vous avec votre compte Songvelope. Vous pouvez ici changer votre mot de passe, télécharger vos données et gérer les groupes dont vous êtes responsable.",
      forgot: "Mot de passe oublié ? Dans l'application, au moment de la connexion, vous trouverez « Mot de passe oublié ? ».",
      hello: (name) => `Bonjour ${name}`,
      name: "Nom",
      passwordTitle: "Changer le mot de passe", oldPassword: "Mot de passe actuel", newPassword: "Nouveau mot de passe", repeat: "Répéter le nouveau mot de passe",
      passwordHint: "Au moins 8 caractères.", savePassword: "Changer le mot de passe",
      passwordDone: "Votre mot de passe a été changé. Tous les autres appareils sont déconnectés ; reconnectez-vous sur chacun d'eux.",
      everywhereTitle: "Se déconnecter partout",
      everywhereText: "Téléphone perdu ou connexion sur l'appareil de quelqu'un d'autre ? Il faudra ensuite se reconnecter sur chaque appareil, celui-ci compris. Les partitions déjà téléchargées sur un appareil y restent.",
      everywhere: "Se déconnecter partout", everywhereDone: "Tous les appareils sont déconnectés.",
      dataTitle: "Vos données",
      dataText: "Un fichier ZIP avec tout ce que ce serveur sait de vous : compte, groupes, réponses, notes et vos propres fichiers PDF. Les partitions et les textes du groupe n'y figurent que sous forme de liste.",
      download: "Télécharger les données", collecting: (i, n) => `Fichier ${i} sur ${n} …`,
      files: ["LISEZMOI.txt", "donnees.json", "fichiers"],
      readme: "Vos données de Songvelope\n\ndonnees.json   tout ce que le serveur a enregistré sur vous, sous forme de texte\nfichiers/      vos propres fichiers PDF\n\naccount : votre compte. organizations, groups : où vous êtes membre, avec votre rôle.\nrecords : ce qui n'appartient qu'à vous (notes, réponses, réglages).\ncontributions : ce que vous avez créé ou modifié en dernier pour les groupes, avec le titre seulement.\n",
      orgTitle: (name) => `Administration : ${name}`,
      groupTitle: (name) => `Groupe : ${name}`,
      invites: "Invitations", noInvites: "Il n'y a pas encore d'invitation.",
      newInvite: "Nouvelle invitation", inviteGroup: "Dans quel groupe ?", orgOnly: "Seulement dans l'organisation, pas encore dans un groupe",
      days: "Valable combien de jours ?", daysHint: "De 1 à 90.", maxUses: "Pour combien de personnes ?", maxUsesHint: "Laissez vide pour un nombre illimité.",
      create: "Créer le lien", showLink: "Afficher le lien", revoke: "Révoquer", inviteReady: "Envoyez ce lien ou montrez le code QR :", qr: "Code QR avec le lien d'invitation",
      cGroup: "Groupe", cUntil: "Valable jusqu'au", cUsed: "Utilisée", cState: "État", cAction: "Action",
      usesOf: (n, max) => (max ? `${n} sur ${max}` : `${n}`),
      states: { valid: "valable", expired: "expirée", revoked: "révoquée", used: "épuisée" },
      older: (n) => `Invitations terminées (${n})`,
      log: "Journal", logText: "Qui a changé des rôles, invité, retiré ou supprimé ? Le serveur efface de lui-même les entrées anciennes.",
      noLog: "Aucune entrée pour l'instant.", cWhen: "Quand", cWho: "Qui", cWhat: "Quoi",
      somebody: "Compte supprimé", operator: "Exploitant du serveur",
      storage: "Espace", storageOf: (used, limit) => (limit ? `${used} utilisés sur ${limit}` : `${used} utilisés, sans limite`),
      cSongs: "Morceaux", cFiles: "Fichiers", allGroups: "Pour tous les groupes", noGroup: "Dans aucun groupe", personal: "PDF personnels des membres", trash: "Corbeille",
      storageNote: "Un morceau présent dans deux groupes compte dans les deux.",
      keys: "Accès pour votre site web",
      keysText: "Avec une clé, votre site web peut afficher les prochaines dates, des setlists ou des titres de morceaux. Il n'obtient jamais de paroles, de partitions, de notes ni de noms de personnes.",
      keysOff: "Désactivé. Aucune clé ne fonctionne.", keysOn: "Activé.", turnOn: "Activer", turnOff: "Désactiver",
      keysAskAdmin: "L'administration de l'organisation doit d'abord l'activer.",
      newKey: "Nouvelle clé", keyName: "Pour quoi ?", keyNameHint: "Par exemple « Site web du chœur ».", keyScopes: "Que peut-elle montrer ?",
      scopes: { events: "les dates", setlists: "les setlists avec les titres", songs: "tous les titres de morceaux" },
      keyDays: "Valable combien de jours ?", keyDaysHint: "De 1 à 730.", createKey: "Créer la clé",
      keyReady: "Votre clé. Elle n'est affichée que cette seule fois :",
      keyUse: (path) => `Adresse : ${path}. La clé se met dans l'en-tête X-SSC-Key.`,
      cName: "Nom", cShows: "Montre", cLastUsed: "Dernière utilisation", noKeys: "Il n'y a pas encore de clé.",
      errors: {
        validation_values_mismatch: "Les deux nouveaux mots de passe sont différents.", short: "Le nouveau mot de passe doit avoir au moins 8 caractères.",
        validation_invalid_old_password: "Le mot de passe actuel est incorrect.", number: "Ce nombre ne convient pas.",
        invalid_days: "Ce nombre de jours ne convient pas.", invalid_max_uses: "Saisissez un nombre de 1 à 1000 ou laissez le champ vide.",
        invalid_scopes: "Choisissez au moins un élément.", validation_required: "Saisissez un nom.", too_many_keys: "Il ne peut pas y avoir plus de 20 clés par groupe.",
        not_stored: "Ce lien ne peut plus être affiché. Créez-en un nouveau.",
      },
      act: (e, d) => ({
        role_changed: `Rôle modifié, ${e.person_name || "quelqu'un"} : ${role(d, d.from)} → ${role(d, d.to)}`,
        member_added: `Ajout : ${e.person_name || "quelqu'un"} (${role(d, d.role)})`,
        member_removed: `Retrait : ${e.person_name || "quelqu'un"}`,
        member_left: d.scope === "group" ? "A quitté le groupe" : "A quitté l'organisation",
        member_joined: "Arrivée avec une invitation",
        invite_created: `Invitation créée : ${d.days} jours, ${d.max_uses ? `pour ${d.max_uses} personnes` : "nombre de personnes illimité"}`,
        invite_revoked: `Invitation révoquée (utilisations : ${d.uses || 0})`,
        deleted: `Suppression : ${kind(d)} « ${d.title} »`, restored: `Restauration : ${kind(d)} « ${d.title} »`, purged: `Suppression définitive : ${kind(d)} « ${d.title} »`,
        rule_changed: `Règle modifiée : « ${{ copies: "Copier des morceaux", private_libraries: "Bibliothèques privées", guest_sets: "Chanter ensemble", storage_limit_mb: "Limite d'espace" }[d.rule] || d.rule} »`,
        group_created: "Groupe créé", renamed: `Nom modifié, ${kind(d)} : « ${d.from} » → « ${d.to} »`,
        read_keys_on: "Accès pour les sites web activé", read_keys_off: "Accès pour les sites web désactivé",
        read_key_created: `Clé « ${d.title} » créée`, read_key_revoked: `Clé « ${d.title} » révoquée`,
        account_deleted: "Compte supprimé", exported: "Organisation exportée", imported: "Organisation reprise d'un autre serveur",
      })[e.action] || e.action,
    },
    it: {
      title: "Il tuo account",
      intro: "Accedi con il tuo account Songvelope. Qui cambi la password, scarichi i tuoi dati e gestisci i gruppi di cui sei responsabile.",
      forgot: "Password dimenticata? Nell'app, quando accedi, trovi «Password dimenticata?».",
      hello: (name) => `Ciao ${name}`,
      name: "Nome",
      passwordTitle: "Cambia password", oldPassword: "Password attuale", newPassword: "Nuova password", repeat: "Ripeti la nuova password",
      passwordHint: "Almeno 8 caratteri.", savePassword: "Cambia password",
      passwordDone: "La tua password è cambiata. Tutti gli altri dispositivi sono stati disconnessi; accedi di nuovo da lì.",
      everywhereTitle: "Esci ovunque",
      everywhereText: "Hai perso il telefono o hai fatto l'accesso su un dispositivo altrui? Dopo bisognerà accedere di nuovo su ogni dispositivo, anche su questo. Gli spartiti già scaricati su un dispositivo restano lì.",
      everywhere: "Esci ovunque", everywhereDone: "Tutti i dispositivi sono stati disconnessi.",
      dataTitle: "I tuoi dati",
      dataText: "Un file ZIP con tutto ciò che questo server sa di te: account, gruppi, risposte, note e i tuoi file PDF. Spartiti e testi del gruppo ci sono solo come elenco.",
      download: "Scarica i dati", collecting: (i, n) => `File ${i} di ${n} …`,
      files: ["LEGGIMI.txt", "dati.json", "file"],
      readme: "I tuoi dati di Songvelope\n\ndati.json   tutto ciò che il server ha salvato su di te, come testo\nfile/       i tuoi file PDF\n\naccount: il tuo account. organizations, groups: dove sei membro, con il tuo ruolo.\nrecords: ciò che è solo tuo (note, risposte, impostazioni).\ncontributions: ciò che hai creato o modificato per ultimo per i gruppi, solo con il titolo.\n",
      orgTitle: (name) => `Amministrazione: ${name}`,
      groupTitle: (name) => `Gruppo: ${name}`,
      invites: "Inviti", noInvites: "Non c'è ancora nessun invito.",
      newInvite: "Nuovo invito", inviteGroup: "In quale gruppo?", orgOnly: "Solo nell'organizzazione, ancora in nessun gruppo",
      days: "Valido per quanti giorni?", daysHint: "Da 1 a 90.", maxUses: "Per quante persone?", maxUsesHint: "Lascia vuoto per non mettere limiti.",
      create: "Crea link", showLink: "Mostra link", revoke: "Revoca", inviteReady: "Invia questo link o mostra il codice QR:", qr: "Codice QR con il link d'invito",
      cGroup: "Gruppo", cUntil: "Valido fino al", cUsed: "Usato", cState: "Stato", cAction: "Azione",
      usesOf: (n, max) => (max ? `${n} di ${max}` : `${n}`),
      states: { valid: "valido", expired: "scaduto", revoked: "revocato", used: "esaurito" },
      older: (n) => `Inviti terminati (${n})`,
      log: "Registro", logText: "Chi ha cambiato ruoli, invitato, rimosso o eliminato? Il server cancella da solo le voci più vecchie.",
      noLog: "Ancora nessuna voce.", cWhen: "Quando", cWho: "Chi", cWhat: "Cosa",
      somebody: "Account eliminato", operator: "Gestore del server",
      storage: "Spazio", storageOf: (used, limit) => (limit ? `${used} di ${limit} occupati` : `${used} occupati, senza limite`),
      cSongs: "Brani", cFiles: "File", allGroups: "Per tutti i gruppi", noGroup: "In nessun gruppo", personal: "PDF personali dei membri", trash: "Cestino",
      storageNote: "Un brano presente in due gruppi conta in entrambi.",
      keys: "Accesso per il vostro sito web",
      keysText: "Con una chiave il vostro sito web può mostrare le prossime date, le scalette o i titoli dei brani. Non fornisce mai testi, spartiti, note o nomi di persone.",
      keysOff: "Disattivato. Nessuna chiave funziona.", keysOn: "Attivato.", turnOn: "Attiva", turnOff: "Disattiva",
      keysAskAdmin: "Prima deve attivarlo un amministratore dell'organizzazione.",
      newKey: "Nuova chiave", keyName: "Per che cosa?", keyNameHint: "Per esempio «Sito web del coro».", keyScopes: "Che cosa può mostrare?",
      scopes: { events: "date", setlists: "scalette con i titoli dei brani", songs: "tutti i titoli dei brani" },
      keyDays: "Valida per quanti giorni?", keyDaysHint: "Da 1 a 730.", createKey: "Crea chiave",
      keyReady: "La tua chiave. Viene mostrata solo questa volta:",
      keyUse: (path) => `Indirizzo: ${path}. La chiave va nell'intestazione X-SSC-Key.`,
      cName: "Nome", cShows: "Mostra", cLastUsed: "Ultimo uso", noKeys: "Non c'è ancora nessuna chiave.",
      errors: {
        validation_values_mismatch: "Le due nuove password sono diverse.", short: "La nuova password deve avere almeno 8 caratteri.",
        validation_invalid_old_password: "La password attuale non è corretta.", number: "Questo numero non va bene.",
        invalid_days: "Questo numero di giorni non va bene.", invalid_max_uses: "Inserisci un numero da 1 a 1000 o lascia vuoto il campo.",
        invalid_scopes: "Scegli almeno una voce.", validation_required: "Inserisci un nome.", too_many_keys: "Non si possono avere più di 20 chiavi per gruppo.",
        not_stored: "Questo link non si può più mostrare. Creane uno nuovo.",
      },
      act: (e, d) => ({
        role_changed: `Ruolo modificato, ${e.person_name || "qualcuno"}: ${role(d, d.from)} → ${role(d, d.to)}`,
        member_added: `Aggiunta: ${e.person_name || "qualcuno"} (${role(d, d.role)})`,
        member_removed: `Rimozione: ${e.person_name || "qualcuno"}`,
        member_left: d.scope === "group" ? "Ha lasciato il gruppo" : "Ha lasciato l'organizzazione",
        member_joined: "Ingresso con un invito",
        invite_created: `Invito creato: ${d.days} giorni, ${d.max_uses ? `per ${d.max_uses} persone` : "senza limite di persone"}`,
        invite_revoked: `Invito revocato (usi: ${d.uses || 0})`,
        deleted: `Eliminazione: ${kind(d)} «${d.title}»`, restored: `Ripristino: ${kind(d)} «${d.title}»`, purged: `Eliminazione definitiva: ${kind(d)} «${d.title}»`,
        rule_changed: `Regola modificata: «${{ copies: "Copiare brani", private_libraries: "Librerie private", guest_sets: "Cantare insieme", storage_limit_mb: "Limite di spazio" }[d.rule] || d.rule}»`,
        group_created: "Gruppo creato", renamed: `Nome modificato, ${kind(d)}: «${d.from}» → «${d.to}»`,
        read_keys_on: "Accesso per siti web attivato", read_keys_off: "Accesso per siti web disattivato",
        read_key_created: `Chiave «${d.title}» creata`, read_key_revoked: `Chiave «${d.title}» revocata`,
        account_deleted: "Account eliminato", exported: "Organizzazione esportata", imported: "Organizzazione presa da un altro server",
      })[e.action] || e.action,
    },
  };
  const kind = (d) => KINDS[SSC.lang][d.kind] || d.kind || "";
  const role = (d, r) => (d.scope === "organization" ? ORG_ROLES : ROLES)[SSC.lang][r] || r || "";

  let notice = "";

  async function draw(main) {
    if (!me.user) {
      main.replaceChildren(signInForm(me, { title: t().title, intro: t().intro, notice, extra: h("p.note", {}, t().forgot) }, () => { notice = ""; return SSC.refresh(); }));
      return;
    }
    const head = h("div.who", {}, h("h1", {}, t().hello(me.user.name || me.user.email)),
      h("button.small.secondary", { type: "button", onclick: () => { me.signOut(); SSC.refresh(); } }, t().signOut));
    main.replaceChildren(head, password(), everywhere(), ownData());
    try {
      await administration(main);
    } catch (error) {
      if (error.code === "session") { notice = t().errors.session; SSC.refresh(); return; }
      main.append(h("section", {}, h("p.error", { role: "alert" }, SSC.explain(error))));
    }
  }

  function password() {
    const old = field(t().oldPassword, { type: "password", autocomplete: "current-password" });
    const fresh = field(t().newPassword, { type: "password", autocomplete: "new-password" }, t().passwordHint);
    const again = field(t().repeat, { type: "password", autocomplete: "new-password" });
    const done = h("p.message", { role: "status", hidden: true }, t().passwordDone);
    return h("section", {}, h("h2", {}, t().passwordTitle),
      // For password managers: which account this is.
      h("input", { type: "email", autocomplete: "username", value: me.user.email, hidden: true, readonly: true }),
      old.node, fresh.node, again.node,
      action(t().savePassword, async () => {
        done.hidden = true;
        const fail = (code) => { const e = new SSC.ApiError(400, {}); e.code = code; throw e; };
        if (Array.from(fresh.input.value).length < 8) fail("short");
        if (fresh.input.value !== again.input.value) fail("validation_values_mismatch");
        try {
          await me.api("PATCH", `/api/collections/users/records/${me.user.id}`, {
            oldPassword: old.input.value, password: fresh.input.value, passwordConfirm: again.input.value,
          });
        } catch (error) {
          if (error.field === "oldPassword") fail("validation_invalid_old_password");
          throw error;
        }
        const user = me.user.email;
        await me.signIn(user, fresh.input.value);
        for (const f of [old, fresh, again]) f.input.value = "";
        done.hidden = false;
      }), done);
  }

  function everywhere() {
    return h("section", {}, h("h2", {}, t().everywhereTitle), h("p", {}, t().everywhereText),
      action(t().everywhere, async () => {
        await me.api("POST", "/api/ssc/account/sign-out-everywhere");
        me.signOut();
        notice = t().everywhereDone;
        SSC.refresh();
      }, "danger"));
  }

  function ownData() {
    const progress = h("p.note", { role: "status" });
    return h("section", {}, h("h2", {}, t().dataTitle), h("p", {}, t().dataText),
      action(t().download, async () => {
        const data = await me.api("GET", "/api/ssc/account/data");
        const [readme, json, folder] = t().files;
        const files = [
          { name: readme, bytes: utf8(t().readme) },
          { name: json, bytes: utf8(JSON.stringify(data, null, 2)) },
        ];
        const used = new Set();
        for (const [i, f] of data.files.entries()) {
          progress.textContent = t().collecting(i + 1, data.files.length);
          const { token } = await me.api("POST", "/api/files/token");
          const response = await fetch(`${f.path}?token=${token}`);
          if (!response.ok) throw new SSC.ApiError(response.status, {});
          files.push({ name: `${folder}/${unique(used, f.name, f.file)}`, bytes: new Uint8Array(await response.arrayBuffer()) });
        }
        progress.textContent = "";
        const url = URL.createObjectURL(zip(files));
        const a = h("a", { href: url, download: `songvelope-${new Date().toISOString().slice(0, 10)}.zip` });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }), progress);
  }

  const utf8 = (text) => new TextEncoder().encode(text);

  /// A file name that works everywhere and is not taken yet.
  function unique(used, name, file) {
    const ext = (/\.[a-z0-9]{1,8}$/i.exec(file) || [""])[0];
    const base = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/\.+$/, "").slice(0, 100) || "datei";
    const plain = base.toLowerCase().endsWith(ext.toLowerCase()) ? base.slice(0, base.length - ext.length) : base;
    let result = plain + ext;
    for (let i = 2; used.has(result.toLowerCase()); i++) result = `${plain} (${i})${ext}`;
    used.add(result.toLowerCase());
    return result;
  }

  let crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = new Uint32Array(256).map((_, n) => {
        for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
        return n;
      });
    }
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  /// A ZIP without compression: PDF files hardly get smaller.
  function zip(files) {
    const parts = [];
    const central = [];
    let offset = 0;
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const record = (values) => {
      const view = new DataView(new ArrayBuffer(values.reduce((n, [size]) => n + size, 0)));
      let at = 0;
      for (const [size, value] of values) {
        if (size === 2) view.setUint16(at, value, true);
        else view.setUint32(at, value, true);
        at += size;
      }
      return new Uint8Array(view.buffer);
    };
    for (const f of files) {
      const name = utf8(f.name);
      const crc = crc32(f.bytes);
      const n = f.bytes.length;
      // 0x800: the names are UTF-8.
      const common = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, day], [4, crc], [4, n], [4, n], [2, name.length], [2, 0]];
      parts.push(record([[4, 0x04034b50], ...common]), name, f.bytes);
      central.push(record([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), name);
      offset += 30 + name.length + n;
    }
    const length = central.reduce((n, p) => n + p.length, 0);
    const end = record([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, length], [4, offset], [2, 0]]);
    return new Blob([...parts, ...central, end], { type: "application/zip" });
  }

  async function administration(main) {
    const mine = { filter: `user = "${me.user.id}" && deleted = false` };
    const [orgs, bands, orgRoles, bandRoles] = await Promise.all([
      me.all("organizations", { filter: "deleted = false", sort: "name" }),
      me.all("bands", { filter: "deleted = false", sort: "name" }),
      me.all("org_memberships", mine),
      me.all("memberships", mine),
    ]);
    for (const org of orgs) {
      const own = bands.filter((b) => b.organization === org.id);
      if (orgRoles.some((m) => m.organization === org.id && m.role === "admin")) {
        const section = h("section", {}, h("h2", {}, t().orgTitle(org.name)));
        main.append(section);
        await invitations(section, org, own, true);
        section.append(await lazy(t().storage, () => storage(org)), await lazy(t().keys, () => keys(org, own, true)), await lazy(t().log, () => log(org)));
        continue;
      }
      const led = own.filter((b) => bandRoles.some((m) => m.band === b.id && m.role === "admin"));
      if (led.length === 0) continue;
      const section = h("section", {}, h("h2", {}, t().orgTitle(org.name)));
      main.append(section);
      await invitations(section, org, led, false);
      section.append(await lazy(t().keys, () => keys(org, led, false)));
    }
  }

  /// A part that loads when it is opened.
  async function lazy(title, load) {
    const body = h("div", {});
    const node = h("details", {}, h("summary", {}, title), body);
    const fill = async () => {
      try {
        body.replaceChildren(...[await load()].flat());
      } catch (error) {
        body.replaceChildren(h("p.error", { role: "alert" }, SSC.explain(error)));
      }
    };
    node.addEventListener("toggle", () => { if (node.open && !body.childNodes.length) fill(); });
    return node;
  }

  function stateOf(invite) {
    if (invite.revoked) return "revoked";
    if (invite.used_by || (invite.max_uses > 0 && invite.uses >= invite.max_uses)) return "used";
    return new Date(invite.expires.replace(" ", "T")) < new Date() ? "expired" : "valid";
  }

  async function invitations(section, org, bands, admin) {
    const names = Object.fromEntries(bands.map((b) => [b.id, b.name]));
    const list = h("div", {});
    const shown = h("div", { role: "status" });

    const showLink = async (url) => {
      const qr = h("div.qr", {});
      shown.replaceChildren(h("p", {}, t().inviteReady), h("p.secret", {}, url), h("div.row", {}, copyButton(url)), qr);
      await qrScript();
      const code = qrcode(0, "M");
      code.addData(url);
      code.make();
      qr.append(h("img", { src: code.createDataURL(8, 0), alt: t().qr }));
      shown.scrollIntoView({ block: "nearest" });
    };

    const load = async () => {
      const all = await me.all("invites", { filter: `organization = "${org.id}"`, sort: "-created" });
      const row = (i) => {
        const state = stateOf(i);
        return [
          i.band ? names[i.band] || "–" : "–", date(i.expires), t().usesOf(i.uses || 0, i.max_uses),
          h(`span.state.${state === "valid" ? "ok" : "warn"}`, {}, t().states[state]),
          state !== "valid" ? "" : h("div.row", {},
            action(t().showLink, async () => showLink((await me.api("GET", `/api/ssc/invites/${i.id}/link`)).url), "secondary"),
            action(t().revoke, async () => { await me.api("PATCH", `/api/collections/invites/records/${i.id}`, { revoked: true }); shown.replaceChildren(); await load(); }, "danger")),
        ];
      };
      const head = [t().cGroup, t().cUntil, t().cUsed, t().cState, t().cAction];
      const open = all.filter((i) => stateOf(i) === "valid");
      const ended = all.filter((i) => stateOf(i) !== "valid");
      list.replaceChildren(
        open.length ? table(t().invites, head, open.map(row)) : h("p.note", {}, t().noInvites),
        ended.length ? h("details", {}, h("summary", {}, t().older(ended.length)), table(t().older(ended.length), head, ended.slice(0, 50).map(row))) : "");
    };

    const select = h("select", { id: `invite-${org.id}` },
      bands.map((b) => h("option", { value: b.id }, b.name)), admin && h("option", { value: "" }, t().orgOnly));
    const days = field(t().days, { type: "number", min: 1, max: 90, value: "7", inputmode: "numeric" }, t().daysHint);
    const uses = field(t().maxUses, { type: "number", min: 1, max: 1000, inputmode: "numeric" }, t().maxUsesHint);
    section.append(h("h3", {}, t().invites), list,
      h("details", {}, h("summary", {}, t().newInvite),
        h("label", { for: `invite-${org.id}` }, t().inviteGroup), select,
        h("div.pair", {}, days.node, uses.node),
        action(t().create, async () => {
          const r = await me.api("POST", "/api/ssc/invites", {
            organization: org.id, band: select.value, days: Number(days.input.value), max_uses: uses.input.value ? Number(uses.input.value) : undefined,
          });
          await showLink(r.url);
          await load();
        })),
      shown);
    await load();
  }

  let qrLoading = null;
  function qrScript() {
    qrLoading = qrLoading || new Promise((resolve, reject) => {
      document.head.append(h("script", { src: "/setup/qrcode.js", onload: resolve, onerror: reject }));
    });
    return qrLoading;
  }

  async function storage(org) {
    const s = await me.api("GET", `/api/ssc/organizations/${org.id}/storage/groups`);
    const right = (text) => ({ text, number: true });
    const rows = s.groups.map((g) => [g.name, g.songs, size(g.song_bytes + g.version_bytes)]);
    if (s.all_groups.songs) rows.push([t().allGroups, s.all_groups.songs, size(s.all_groups.song_bytes)]);
    if (s.no_group.songs) rows.push([t().noGroup, s.no_group.songs, size(s.no_group.song_bytes)]);
    if (s.personal_bytes) rows.push([t().personal, "", size(s.personal_bytes)]);
    if (s.trash_bytes) rows.push([t().trash, "", size(s.trash_bytes)]);
    const share = s.limit_bytes ? Math.min(100, (s.used_bytes / s.limit_bytes) * 100) : 0;
    const filled = h("span", {});
    filled.style.width = `${share}%`;
    return [
      h("p", {}, t().storageOf(size(s.used_bytes), s.limit_bytes ? size(s.limit_bytes) : "")),
      s.limit_bytes ? h("div.bar", { "aria-hidden": "true" }, filled) : "",
      table(t().storage, [t().cGroup, right(t().cSongs), right(t().cFiles)], rows),
      h("p.note", {}, t().storageNote),
    ];
  }

  async function log(org) {
    const r = await me.api("GET", `/api/collections/audit_log/records?${new URLSearchParams({ perPage: 200, sort: "-created", filter: `organization = "${org.id}"` })}`);
    const rows = r.items.map((e) => {
      const d = e.details || {};
      return [date(e.created, true), d.operator ? t().operator : e.actor_name || t().somebody, t().act(e, d), e.band_name || "–"];
    });
    return [h("p.note", {}, t().logText), rows.length ? table(t().log, [t().cWhen, t().cWho, t().cWhat, t().cGroup], rows) : h("p", {}, t().noLog)];
  }

  async function keys(org, bands, admin) {
    const box = h("div", {});
    const load = async () => {
      const now = await me.api("GET", `/api/collections/organizations/records/${org.id}`);
      const list = (await me.all("read_keys", { sort: "-created" })).filter((k) => bands.some((b) => b.id === k.band));
      const active = (k) => !k.revoked && new Date(k.expires.replace(" ", "T")) > new Date();
      const names = Object.fromEntries(bands.map((b) => [b.id, b.name]));
      const parts = [
        h("p", {}, t().keysText),
        h("div.row", {}, h(`span.state.${now.read_keys ? "ok" : "warn"}`, {}, now.read_keys ? t().keysOn : t().keysOff),
          admin ? action(now.read_keys ? t().turnOff : t().turnOn, async () => {
            await me.api("PATCH", `/api/collections/organizations/records/${org.id}`, { read_keys: !now.read_keys });
            await load();
          }, "secondary") : !now.read_keys && h("span.note", {}, t().keysAskAdmin)),
      ];
      if (list.length) {
        parts.push(table(t().keys, [t().cName, t().cGroup, t().cShows, t().cUntil, t().cLastUsed, t().cAction], list.map((k) => [
          k.name, names[k.band], k.scopes.map((s) => t().scopes[s]).join(", "), k.revoked ? t().states.revoked : date(k.expires), date(k.last_used),
          active(k) ? action(t().revoke, async () => { await me.api("POST", `/api/ssc/read-keys/${k.id}/revoke`); await load(); }, "danger") : "",
        ])));
      } else if (now.read_keys) {
        parts.push(h("p.note", {}, t().noKeys));
      }
      if (now.read_keys && bands.length) parts.push(newKey(org, bands, load));
      box.replaceChildren(...parts);
    };
    await load();
    return box;
  }

  function newKey(org, bands, load) {
    const name = field(t().keyName, { maxlength: 100 }, t().keyNameHint);
    const select = h("select", { id: `key-${org.id}` }, bands.map((b) => h("option", { value: b.id }, b.name)));
    const days = field(t().keyDays, { type: "number", min: 1, max: 730, value: "365", inputmode: "numeric" }, t().keyDaysHint);
    const boxes = Object.entries(t().scopes).map(([value, label]) => {
      const input = h("input", { type: "checkbox", value });
      input.checked = value === "events";
      return { input, node: h("label", {}, input, label) };
    });
    return h("div", {}, h("details", {}, h("summary", {}, t().newKey), name.node,
      h("label", { for: `key-${org.id}` }, t().cGroup), select, days.node,
      h("fieldset.choices", {}, h("legend", {}, t().keyScopes), boxes.map((b) => b.node)),
      action(t().createKey, async () => {
        const r = await me.api("POST", "/api/ssc/read-keys", {
          band: select.value, name: name.input.value, days: Number(days.input.value), scopes: boxes.filter((b) => b.input.checked).map((b) => b.input.value),
        });
        const first = boxes.find((b) => b.input.checked).input.value;
        await load();
        // Below the new list, which was just drawn again.
        document.getElementById(`key-shown-${org.id}`).replaceChildren(h("p", {}, t().keyReady), h("p.secret", {}, r.key), h("div.row", {}, copyButton(r.key)),
          h("p.note", {}, t().keyUse(`${location.origin}/api/ssc/read/${first}`)));
      })), h("div", { id: `key-shown-${org.id}`, role: "status" }));
  }

  SSC.start(TEXTS, draw);
})();
