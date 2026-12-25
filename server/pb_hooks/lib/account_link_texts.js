// Texts of the pages behind the links in account mails (ADR-0016, issue
// #1801), in the app's languages (ADR-0008).

const TEXTS = {
  de: {
    email: "E-Mail",
    password: "Neues Passwort",
    passwordConfirm: "Passwort bestätigen",
    passwordHint: (min) => `Mindestens ${min} Zeichen.`,
    passwordTooLong: (max) => `Höchstens ${max} Zeichen.`,
    passwordMismatch: "Die Passwörter stimmen nicht überein.",
    resetTitle: "Passwort zurücksetzen",
    resetButton: "Passwort speichern",
    resetDoneTitle: "Passwort geändert",
    resetDone: "Melde dich in SongSetCentral mit dem neuen Passwort an, auf allen deinen Geräten.",
    goneTitle: "Link nicht mehr gültig",
    resetGone:
      "Dieser Link ist ungültig, abgelaufen oder schon verwendet. " +
      "Fordere in SongSetCentral mit «Passwort vergessen?» einen neuen an.",
    confirmTitle: "E-Mail-Adresse bestätigen",
    confirmQuestion: (email) => `Gehört ${email} zu deinem Konto bei SongSetCentral?`,
    confirmButton: "Adresse bestätigen",
    confirmDoneTitle: "Adresse bestätigt",
    confirmDone: "Du kannst dich jetzt in SongSetCentral anmelden.",
    confirmGone:
      "Dieser Link ist ungültig oder abgelaufen. " +
      "Melde dich in SongSetCentral an, dann bekommst du eine neue Mail.",
  },
  en: {
    email: "Email",
    password: "New password",
    passwordConfirm: "Confirm password",
    passwordHint: (min) => `At least ${min} characters.`,
    passwordTooLong: (max) => `At most ${max} characters.`,
    passwordMismatch: "The passwords do not match.",
    resetTitle: "Reset password",
    resetButton: "Save password",
    resetDoneTitle: "Password changed",
    resetDone: "Sign in to SongSetCentral with the new password, on all your devices.",
    goneTitle: "Link no longer valid",
    resetGone:
      "This link is invalid, expired or already used. " +
      "Request a new one in SongSetCentral with “Forgot password?”.",
    confirmTitle: "Confirm your email address",
    confirmQuestion: (email) => `Does ${email} belong to your SongSetCentral account?`,
    confirmButton: "Confirm address",
    confirmDoneTitle: "Address confirmed",
    confirmDone: "You can now sign in to SongSetCentral.",
    confirmGone:
      "This link is invalid or expired. " +
      "Sign in to SongSetCentral and you get a new mail.",
  },
  fr: {
    email: "E-mail",
    password: "Nouveau mot de passe",
    passwordConfirm: "Confirmer le mot de passe",
    passwordHint: (min) => `Au moins ${min} caractères.`,
    passwordTooLong: (max) => `Au plus ${max} caractères.`,
    passwordMismatch: "Les mots de passe ne correspondent pas.",
    resetTitle: "Réinitialiser le mot de passe",
    resetButton: "Enregistrer le mot de passe",
    resetDoneTitle: "Mot de passe changé",
    resetDone: "Connecte-toi à SongSetCentral avec le nouveau mot de passe, sur tous tes appareils.",
    goneTitle: "Lien plus valable",
    resetGone:
      "Ce lien n’est pas valable, a expiré ou a déjà été utilisé. " +
      "Demandes-en un nouveau dans SongSetCentral avec « Mot de passe oublié ? ».",
    confirmTitle: "Confirmer l’adresse e-mail",
    confirmQuestion: (email) => `L’adresse ${email} appartient-elle à ton compte SongSetCentral ?`,
    confirmButton: "Confirmer l’adresse",
    confirmDoneTitle: "Adresse confirmée",
    confirmDone: "Tu peux maintenant te connecter à SongSetCentral.",
    confirmGone:
      "Ce lien n’est pas valable ou a expiré. " +
      "Connecte-toi à SongSetCentral et tu recevras un nouvel e-mail.",
  },
  it: {
    email: "E-mail",
    password: "Nuova password",
    passwordConfirm: "Conferma password",
    passwordHint: (min) => `Almeno ${min} caratteri.`,
    passwordTooLong: (max) => `Al massimo ${max} caratteri.`,
    passwordMismatch: "Le password non coincidono.",
    resetTitle: "Reimposta password",
    resetButton: "Salva password",
    resetDoneTitle: "Password cambiata",
    resetDone: "Accedi a SongSetCentral con la nuova password, su tutti i tuoi dispositivi.",
    goneTitle: "Link non più valido",
    resetGone:
      "Questo link non è valido, è scaduto o è già stato usato. " +
      "Richiedine uno nuovo in SongSetCentral con «Password dimenticata?».",
    confirmTitle: "Conferma l'indirizzo e-mail",
    confirmQuestion: (email) => `${email} appartiene al tuo account SongSetCentral?`,
    confirmButton: "Conferma indirizzo",
    confirmDoneTitle: "Indirizzo confermato",
    confirmDone: "Ora puoi accedere a SongSetCentral.",
    confirmGone:
      "Questo link non è valido o è scaduto. " +
      "Accedi a SongSetCentral e riceverai una nuova e-mail.",
  },
  es: {
    email: "Correo electrónico",
    password: "Nueva contraseña",
    passwordConfirm: "Confirmar contraseña",
    passwordHint: (min) => `Al menos ${min} caracteres.`,
    passwordTooLong: (max) => `Como máximo ${max} caracteres.`,
    passwordMismatch: "Las contraseñas no coinciden.",
    resetTitle: "Restablecer contraseña",
    resetButton: "Guardar contraseña",
    resetDoneTitle: "Contraseña cambiada",
    resetDone: "Inicia sesión en SongSetCentral con la nueva contraseña, en todos tus dispositivos.",
    goneTitle: "El enlace ya no es válido",
    resetGone:
      "Este enlace no es válido, ha caducado o ya se ha usado. " +
      "Pide uno nuevo en SongSetCentral con «¿Olvidaste la contraseña?».",
    confirmTitle: "Confirmar la dirección de correo",
    confirmQuestion: (email) => `¿Pertenece ${email} a tu cuenta de SongSetCentral?`,
    confirmButton: "Confirmar dirección",
    confirmDoneTitle: "Dirección confirmada",
    confirmDone: "Ya puedes iniciar sesión en SongSetCentral.",
    confirmGone:
      "Este enlace no es válido o ha caducado. " +
      "Inicia sesión en SongSetCentral y recibirás un nuevo correo.",
  },
  pt: {
    email: "E-mail",
    password: "Nova palavra-passe",
    passwordConfirm: "Confirmar palavra-passe",
    passwordHint: (min) => `Pelo menos ${min} caracteres.`,
    passwordTooLong: (max) => `No máximo ${max} caracteres.`,
    passwordMismatch: "As palavras-passe não coincidem.",
    resetTitle: "Repor palavra-passe",
    resetButton: "Guardar palavra-passe",
    resetDoneTitle: "Palavra-passe alterada",
    resetDone: "Inicia sessão no SongSetCentral com a nova palavra-passe, em todos os teus dispositivos.",
    goneTitle: "A ligação já não é válida",
    resetGone:
      "Esta ligação é inválida, expirou ou já foi usada. " +
      "Pede uma nova no SongSetCentral com «Esqueceste a palavra-passe?».",
    confirmTitle: "Confirmar o endereço de e-mail",
    confirmQuestion: (email) => `${email} pertence à tua conta do SongSetCentral?`,
    confirmButton: "Confirmar endereço",
    confirmDoneTitle: "Endereço confirmado",
    confirmDone: "Já podes iniciar sessão no SongSetCentral.",
    confirmGone:
      "Esta ligação é inválida ou expirou. " +
      "Inicia sessão no SongSetCentral e recebes um novo e-mail.",
  },
};

module.exports = { LANGUAGES: Object.keys(TEXTS), TEXTS };
