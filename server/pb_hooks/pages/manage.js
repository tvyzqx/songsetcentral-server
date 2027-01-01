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
    es: {
      orgs: "Organizaciones", accounts: "Cuentas", rules: "Reglas",
      orgsText: "Una organización es una asociación, una escuela o simplemente una banda. Dentro hay grupos con sus canciones y setlists.",
      orgsNone: "Aún no hay ninguna organización.",
      cGroups: "Grupos", cPeople: "Personas", cAdmins: "Admins", cSpace: "Espacio", cState: "Estado", cName: "Nombre", cRole: "Función", cAction: "Acción", cEmail: "Correo", cSince: "Desde", cOrgs: "Organizaciones", cKind: "Tipo",
      noAdmin: "sin admin", ofLimit: (used, limit) => (limit ? `${used} de ${limit}` : used),
      closedTitle: (n) => `Cerradas (${n})`, closedText: (days) => `Las organizaciones cerradas se pueden recuperar durante ${days} días; después el servidor las borra para siempre.`,
      until: (d) => `hasta el ${d}`, openLinks: "Invitaciones abiertas para nuevas organizaciones", linkFor: (d) => `válida hasta el ${d}`,
      newOrg: "Nueva organización", newName: "Nombre de la organización", newNameHint: "Por ejemplo «Escuela de música Villanueva».",
      newAdmin: "¿Quién la administra?", newLink: "Crear un enlace de invitación: quien lo abra será admin", newAccount: "Alguien con cuenta en este servidor",
      newEmail: "Correo de la cuenta", create: "Crear", made: (n) => `Envía este enlace a la persona que vaya a administrar «${n}». Sirve una sola vez y durante 7 días. Quien aún no tenga cuenta crea una en el momento.`,
      showLink: "Mostrar enlace", takeBack: "Retirar", open: "Abrir", back: "Todas las organizaciones",
      settings: "Nombre y espacio", limit: "Límite de espacio en MB", limitHint: (d) => `Déjalo vacío para usar el valor del servidor${d ? ` (${d})` : ""}.`, save: "Guardar", saved: "Guardado.",
      groupsTitle: "Grupos", groupsText: "Los grupos los crea un admin de la organización en la aplicación.", noGroups: "Aún no hay ningún grupo.",
      peopleTitle: "Personas y funciones", peopleText: "Los admins administran todo en la organización. Quienes tienen la función «Biblioteca» cuidan todas las canciones. Una organización conserva siempre al menos un admin.",
      roles: { admin: "Administración", librarian: "Biblioteca", member: "Miembro" }, groupRoles: { admin: "responsable", planner: "planificación", member: "miembro" },
      kinds: { band: "Banda", choir: "Coro", orchestra: "Orquesta", club: "Asociación", school: "Escuela", other: "Otro" },
      remove: "Quitar", removeAsk: (p, o) => `¿Quitar a ${p} de «${o}»? La persona deja también todos sus grupos. Su cuenta se conserva.`,
      add: "Añadir a una persona", addText: "Solo personas que ya tienen cuenta en este servidor. A las demás las invita un admin en la aplicación.", addButton: "Añadir",
      rulesTitle: "Reglas de esta organización", rulesUp: "Estos ajustes solo cuentan donde «Reglas» deja decidir a las organizaciones. Los admins también pueden cambiarlos en la aplicación.",
      decided: (x) => `Fijado por el servidor: ${x}`, yes: "permitido", no: "no permitido",
      copies: "Copiar canciones a la biblioteca propia", copiesModes: { "": "Cada grupo decide", yes: "Permitido en todas partes", no: "No permitido en ninguna parte" },
      privateAllow: "Permitir bibliotecas privadas", guestsAllow: "Permitir «Cantar juntos» para invitados",
      end: "Cerrar y borrar", close: "Cerrar la organización", closeText: (days) => `Todos los grupos, canciones y setlists desaparecen para todos los miembros. Las cuentas se conservan. Durante ${days} días puedes recuperarlo todo.`,
      closeAsk: (n) => `¿Cerrar «${n}»? Todos los miembros pierden al momento el acceso a sus grupos y canciones.`,
      isClosed: (d) => `Cerrada. Se borrará para siempre el ${d}.`, restore: "Recuperar", purge: "Borrar ya para siempre",
      purgeAsk: (n) => `Esto no se puede deshacer; solo las copias antiguas conservan los datos. Para confirmar, escribe el nombre:\n${n}`,
      search: "Nombre o correo", find: "Buscar", found: (n) => (n === 1 ? "1 cuenta" : `${n} cuentas`), noOrg: "en ninguna organización", unverified: "sin confirmar",
      more: "Mostrar más", password: "Enlace para nueva contraseña", passwordReady: (p, m) => `Con este enlace, ${p} elige una nueva contraseña. Vale durante ${m} minutos. Dáselo solo a esa persona.`,
      accountsText: "Todas las cuentas de este servidor. A propósito no se indica si alguien tiene una biblioteca privada.",
      copiesTitle: "Copiar canciones a la biblioteca propia", copiesText: "¿Pueden los miembros copiar para sí canciones de sus grupos y conservarlas al irse? La aplicación lo respeta. Técnicamente no se puede impedir una copia: quien ve una canción también puede exportarla.",
      copiesWho: "¿Quién decide?", copiesOp: { organizations: "Deciden las organizaciones y los grupos", on: "Permitido en todas partes", off: "No permitido en ninguna parte, tampoco para responsables" },
      copiesHint: "Si una organización no decide nada, cuenta el ajuste de cada grupo. Allí los responsables siempre pueden, los miembros de bandas también; en los demás casos no.",
      signUp: "Nuevas cuentas y organizaciones", signUpModes: { invite_only: "Las cuentas solo se crean con invitación, y las organizaciones solo las creas tú.", open: "Cualquier persona puede crear una cuenta y una organización." },
      signUpHow: "Está en la configuración del servidor: SSC_REGISTRATION=invite_only u open; después hay que reiniciarlo.",
      errors: {
        validation_required: "Escribe un nombre.", validation_max_text_constraint: "El nombre es demasiado largo.", no_account: "Aquí no hay ninguna cuenta con esta dirección.", last_admin: "Es el último admin. Nombra antes a otra persona.",
        invalid_limit: "Escribe un número entero a partir de 1 o deja el campo vacío.", confirm_missing: "El nombre no coincide. No se ha borrado nada.", not_stored: "Este enlace ya no se puede mostrar. Crea uno nuevo.",
        closed: "Esta organización está cerrada.",
      },
    },
    fr: {
      orgs: "Organisations", accounts: "Comptes", rules: "Règles",
      orgsText: "Une organisation est une association, une école ou simplement un groupe de musique. Elle contient des groupes avec leurs morceaux et leurs setlists.",
      orgsNone: "Il n'y a pas encore d'organisation.",
      cGroups: "Groupes", cPeople: "Personnes", cAdmins: "Admins", cSpace: "Espace", cState: "État", cName: "Nom", cRole: "Rôle", cAction: "Action", cEmail: "E-mail", cSince: "Depuis", cOrgs: "Organisations", cKind: "Type",
      noAdmin: "pas d'admin", ofLimit: (used, limit) => (limit ? `${used} sur ${limit}` : used),
      closedTitle: (n) => `Fermées (${n})`, closedText: (days) => `Les organisations fermées peuvent être récupérées pendant ${days} jours ; ensuite, le serveur les supprime définitivement.`,
      until: (d) => `jusqu'au ${d}`, openLinks: "Invitations ouvertes pour de nouvelles organisations", linkFor: (d) => `valable jusqu'au ${d}`,
      newOrg: "Nouvelle organisation", newName: "Nom de l'organisation", newNameHint: "Par exemple « École de musique de Villeneuve ».",
      newAdmin: "Qui l'administre ?", newLink: "Créer un lien d'invitation : la personne qui l'ouvre devient admin", newAccount: "Quelqu'un qui a un compte sur ce serveur",
      newEmail: "E-mail du compte", create: "Créer", made: (n) => `Envoyez ce lien à la personne qui doit administrer « ${n} ». Il ne sert qu'une fois et vaut 7 jours. Sans compte, elle en crée un au passage.`,
      showLink: "Afficher le lien", takeBack: "Retirer", open: "Ouvrir", back: "Toutes les organisations",
      settings: "Nom et espace", limit: "Limite d'espace en Mo", limitHint: (d) => `Laissez vide pour la valeur du serveur${d ? ` (${d})` : ""}.`, save: "Enregistrer", saved: "Enregistré.",
      groupsTitle: "Groupes", groupsText: "Un admin de l'organisation crée les groupes dans l'application.", noGroups: "Aucun groupe pour l'instant.",
      peopleTitle: "Personnes et rôles", peopleText: "Les admins gèrent tout dans l'organisation. Les bibliothécaires s'occupent de tous les morceaux. Une organisation garde toujours au moins un admin.",
      roles: { admin: "Administration", librarian: "Bibliothèque", member: "Membre" }, groupRoles: { admin: "responsable", planner: "planification", member: "membre" },
      kinds: { band: "Groupe de musique", choir: "Chœur", orchestra: "Orchestre", club: "Association", school: "École", other: "Autre" },
      remove: "Retirer", removeAsk: (p, o) => `Retirer ${p} de « ${o} » ? La personne quitte aussi tous les groupes qu'elle contient. Son compte est conservé.`,
      add: "Ajouter une personne", addText: "Uniquement des personnes qui ont déjà un compte sur ce serveur. Un admin invite les autres dans l'application.", addButton: "Ajouter",
      rulesTitle: "Règles de cette organisation", rulesUp: "Ces réglages ne comptent que là où « Règles » laisse décider les organisations. Les admins peuvent aussi les changer dans l'application.",
      decided: (x) => `Fixé par le serveur : ${x}`, yes: "autorisé", no: "non autorisé",
      copies: "Copier des morceaux dans sa propre bibliothèque", copiesModes: { "": "Chaque groupe décide", yes: "Autorisé partout", no: "Autorisé nulle part" },
      privateAllow: "Autoriser les bibliothèques privées", guestsAllow: "Autoriser « Chanter ensemble » pour les invités",
      end: "Fermer et supprimer", close: "Fermer l'organisation", closeText: (days) => `Tous les groupes, morceaux et setlists disparaissent chez tous les membres. Les comptes sont conservés. Vous pouvez tout récupérer pendant ${days} jours.`,
      closeAsk: (n) => `Fermer « ${n} » ? Tous les membres perdent aussitôt l'accès à leurs groupes et à leurs morceaux.`,
      isClosed: (d) => `Fermée. Sera supprimée définitivement le ${d}.`, restore: "Récupérer", purge: "Supprimer définitivement maintenant",
      purgeAsk: (n) => `C'est irréversible ; seules d'anciennes sauvegardes contiennent encore les données. Pour confirmer, saisissez le nom :\n${n}`,
      search: "Nom ou e-mail", find: "Rechercher", found: (n) => (n <= 1 ? `${n} compte` : `${n} comptes`), noOrg: "dans aucune organisation", unverified: "non confirmé",
      more: "Afficher plus", password: "Lien pour un nouveau mot de passe", passwordReady: (p, m) => `Avec ce lien, ${p} choisit un nouveau mot de passe. Il est valable ${m} minutes. Ne le donnez qu'à cette personne.`,
      accountsText: "Tous les comptes de ce serveur. Volontairement, rien n'indique ici si quelqu'un a une bibliothèque privée.",
      copiesTitle: "Copier des morceaux dans sa propre bibliothèque", copiesText: "Les membres peuvent-ils copier pour eux des morceaux de leurs groupes et les garder en partant ? L'application respecte ce choix. Techniquement, on ne peut pas empêcher une copie : qui voit un morceau peut aussi l'exporter.",
      copiesWho: "Qui décide ?", copiesOp: { organizations: "Les organisations et les groupes décident", on: "Autorisé partout", off: "Autorisé nulle part, même pas pour les responsables" },
      copiesHint: "Si une organisation ne décide rien, c'est le réglage de chaque groupe qui compte. Là, les responsables peuvent toujours copier, les membres des groupes de musique aussi, les autres non.",
      signUp: "Nouveaux comptes et organisations", signUpModes: { invite_only: "Les comptes se créent uniquement sur invitation, et personne d'autre que vous ne crée d'organisations.", open: "Toute personne peut créer un compte et une organisation." },
      signUpHow: "Cela se trouve dans la configuration du serveur : SSC_REGISTRATION=invite_only ou open, puis redémarrage.",
      errors: {
        validation_required: "Saisissez un nom.", validation_max_text_constraint: "Le nom est trop long.", no_account: "Il n'y a ici aucun compte avec cette adresse.", last_admin: "C'est le dernier admin. Nommez d'abord quelqu'un d'autre.",
        invalid_limit: "Saisissez un nombre entier à partir de 1 ou laissez le champ vide.", confirm_missing: "Le nom ne correspond pas. Rien n'a été supprimé.", not_stored: "Ce lien ne peut plus être affiché. Créez-en un nouveau.",
        closed: "Cette organisation est fermée.",
      },
    },
    it: {
      orgs: "Organizzazioni", accounts: "Account", rules: "Regole",
      orgsText: "Un'organizzazione è un'associazione, una scuola o semplicemente una band. Contiene gruppi con i loro brani e le loro scalette.",
      orgsNone: "Non c'è ancora nessuna organizzazione.",
      cGroups: "Gruppi", cPeople: "Persone", cAdmins: "Admin", cSpace: "Spazio", cState: "Stato", cName: "Nome", cRole: "Ruolo", cAction: "Azione", cEmail: "E-mail", cSince: "Dal", cOrgs: "Organizzazioni", cKind: "Tipo",
      noAdmin: "nessun admin", ofLimit: (used, limit) => (limit ? `${used} di ${limit}` : used),
      closedTitle: (n) => `Chiuse (${n})`, closedText: (days) => `Le organizzazioni chiuse si possono recuperare per ${days} giorni, poi il server le elimina definitivamente.`,
      until: (d) => `fino al ${d}`, openLinks: "Inviti aperti per nuove organizzazioni", linkFor: (d) => `valido fino al ${d}`,
      newOrg: "Nuova organizzazione", newName: "Nome dell'organizzazione", newNameHint: "Per esempio «Scuola di musica Villanova».",
      newAdmin: "Chi la amministra?", newLink: "Crea un link d'invito: chi lo apre diventa admin", newAccount: "Qualcuno con un account su questo server",
      newEmail: "E-mail dell'account", create: "Crea", made: (n) => `Invia questo link alla persona che deve amministrare «${n}». Funziona una volta sola e vale 7 giorni. Chi non ha ancora un account ne crea uno in quel momento.`,
      showLink: "Mostra link", takeBack: "Ritira", open: "Apri", back: "Tutte le organizzazioni",
      settings: "Nome e spazio", limit: "Limite di spazio in MB", limitHint: (d) => `Lascia vuoto per usare il valore del server${d ? ` (${d})` : ""}.`, save: "Salva", saved: "Salvato.",
      groupsTitle: "Gruppi", groupsText: "I gruppi li crea un admin dell'organizzazione nell'app.", noGroups: "Ancora nessun gruppo.",
      peopleTitle: "Persone e ruoli", peopleText: "Gli admin amministrano tutto nell'organizzazione. Chi ha il ruolo «Libreria» cura tutti i brani. Un'organizzazione mantiene sempre almeno un admin.",
      roles: { admin: "Amministrazione", librarian: "Libreria", member: "Membro" }, groupRoles: { admin: "responsabile", planner: "pianificazione", member: "membro" },
      kinds: { band: "Band", choir: "Coro", orchestra: "Orchestra", club: "Associazione", school: "Scuola", other: "Altro" },
      remove: "Rimuovi", removeAsk: (p, o) => `Rimuovere ${p} da «${o}»? La persona lascia così anche tutti i gruppi al suo interno. Il suo account resta.`,
      add: "Aggiungi una persona", addText: "Solo persone che hanno già un account su questo server. Tutte le altre le invita un admin nell'app.", addButton: "Aggiungi",
      rulesTitle: "Regole di questa organizzazione", rulesUp: "Queste opzioni valgono solo dove «Regole» lascia decidere alle organizzazioni. Gli admin possono cambiarle anche nell'app.",
      decided: (x) => `Stabilito dal server: ${x}`, yes: "consentito", no: "non consentito",
      copies: "Copiare brani nella propria libreria", copiesModes: { "": "Ogni gruppo decide", yes: "Consentito ovunque", no: "Non consentito da nessuna parte" },
      privateAllow: "Consenti librerie private", guestsAllow: "Consenti «Cantare insieme» per gli ospiti",
      end: "Chiudi ed elimina", close: "Chiudi organizzazione", closeText: (days) => `Tutti i gruppi, i brani e le scalette spariscono per tutti i membri. Gli account restano. Per ${days} giorni puoi recuperare tutto.`,
      closeAsk: (n) => `Chiudere «${n}»? Tutti i membri perdono subito l'accesso ai loro gruppi e brani.`,
      isClosed: (d) => `Chiusa. Sarà eliminata definitivamente il ${d}.`, restore: "Recupera", purge: "Elimina subito definitivamente",
      purgeAsk: (n) => `Non si può annullare; solo i backup più vecchi contengono ancora i dati. Per confermare inserisci il nome:\n${n}`,
      search: "Nome o e-mail", find: "Cerca", found: (n) => `${n} account`, noOrg: "in nessuna organizzazione", unverified: "non confermato",
      more: "Mostra altri", password: "Link per una nuova password", passwordReady: (p, m) => `Con questo link ${p} sceglie una nuova password. Vale ${m} minuti. Dallo solo a questa persona.`,
      accountsText: "Tutti gli account di questo server. Di proposito qui non è indicato se qualcuno ha una libreria privata.",
      copiesTitle: "Copiare brani nella propria libreria", copiesText: "I membri possono copiare per sé i brani dei loro gruppi e tenerli quando se ne vanno? L'app rispetta questa scelta. Tecnicamente una copia non si può impedire: chi vede un brano può anche esportarlo.",
      copiesWho: "Chi decide?", copiesOp: { organizations: "Decidono le organizzazioni e i gruppi", on: "Consentito ovunque", off: "Non consentito da nessuna parte, nemmeno ai responsabili" },
      copiesHint: "Se un'organizzazione non decide nulla, vale l'impostazione di ogni gruppo. Lì i responsabili possono sempre, i membri delle band anche, gli altri no.",
      signUp: "Nuovi account e organizzazioni", signUpModes: { invite_only: "Gli account si creano solo su invito, e le organizzazioni le crei solo tu.", open: "Chiunque può creare un account e un'organizzazione." },
      signUpHow: "Si trova nella configurazione del server: SSC_REGISTRATION=invite_only oppure open, poi va riavviato.",
      errors: {
        validation_required: "Inserisci un nome.", validation_max_text_constraint: "Il nome è troppo lungo.", no_account: "Qui non c'è nessun account con questo indirizzo.", last_admin: "È l'ultimo admin. Prima nomina qualcun altro.",
        invalid_limit: "Inserisci un numero intero da 1 in su o lascia vuoto il campo.", confirm_missing: "Il nome non corrisponde. Non è stato eliminato nulla.", not_stored: "Questo link non si può più mostrare. Creane uno nuovo.",
        closed: "Questa organizzazione è chiusa.",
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
