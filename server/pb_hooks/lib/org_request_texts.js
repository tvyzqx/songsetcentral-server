// Texts of the mails to the person who asked for an organization
// (ADR-0079), in the app's languages (ADR-0008); the operator's mail and
// pages are English. `name` is the organization, `url` a founder
// invitation, `days` how long it is valid.

const TEXTS = {
  de: {
    approvedSubject: (name) => `SongSetCentral: Deine Organisation «${name}» ist eingerichtet`,
    approvedAccount: (name) =>
      `Deine Anfrage wurde bestätigt. Die Organisation «${name}» gibt es jetzt, und du bist ihr Admin.\n\n` +
      `Sie erscheint in SongSetCentral nach der nächsten Synchronisation unter «Einstellungen → Organisation & Bands».`,
    approvedGuest: (name, url, days) =>
      `Deine Anfrage für die Organisation «${name}» wurde bestätigt.\n\n` +
      `Öffne diesen Link, erstelle dein Konto und gründe die Organisation; du wirst ihr Admin. ` +
      `Der Link ist ${days} Tage gültig und kann einmal verwendet werden.\n\n${url}`,
    declinedSubject: (name) => `SongSetCentral: Deine Anfrage für «${name}»`,
    declined: (name) => `Deine Anfrage für die Organisation «${name}» wurde abgelehnt.`,
    reason: "Begründung des Betreibers:",
  },
  en: {
    approvedSubject: (name) => `SongSetCentral: your organization “${name}” is set up`,
    approvedAccount: (name) =>
      `Your request was approved. The organization “${name}” now exists, and you are its admin.\n\n` +
      `It appears in SongSetCentral after the next sync, under “Settings → Organization & bands”.`,
    approvedGuest: (name, url, days) =>
      `Your request for the organization “${name}” was approved.\n\n` +
      `Open this link, create your account and found the organization; you become its admin. ` +
      `The link is valid for ${days} days and can be used once.\n\n${url}`,
    declinedSubject: (name) => `SongSetCentral: your request for “${name}”`,
    declined: (name) => `Your request for the organization “${name}” was declined.`,
    reason: "Reason given by the operator:",
  },
  fr: {
    approvedSubject: (name) => `SongSetCentral : ton organisation « ${name} » est créée`,
    approvedAccount: (name) =>
      `Ta demande a été acceptée. L’organisation « ${name} » existe maintenant, et tu en es l’admin.\n\n` +
      `Elle apparaît dans SongSetCentral après la prochaine synchronisation, sous « Réglages → Organisation et groupes ».`,
    approvedGuest: (name, url, days) =>
      `Ta demande pour l’organisation « ${name} » a été acceptée.\n\n` +
      `Ouvre ce lien, crée ton compte et fonde l’organisation ; tu en deviens l’admin. ` +
      `Le lien est valable ${days} jours et ne peut être utilisé qu’une fois.\n\n${url}`,
    declinedSubject: (name) => `SongSetCentral : ta demande pour « ${name} »`,
    declined: (name) => `Ta demande pour l’organisation « ${name} » a été refusée.`,
    reason: "Motif donné par l’exploitant :",
  },
  it: {
    approvedSubject: (name) => `SongSetCentral: la tua organizzazione «${name}» è pronta`,
    approvedAccount: (name) =>
      `La tua richiesta è stata approvata. L'organizzazione «${name}» ora esiste e tu ne sei l'admin.\n\n` +
      `Appare in SongSetCentral dopo la prossima sincronizzazione, in «Impostazioni → Organizzazione e band».`,
    approvedGuest: (name, url, days) =>
      `La tua richiesta per l'organizzazione «${name}» è stata approvata.\n\n` +
      `Apri questo link, crea il tuo account e fonda l'organizzazione; ne diventi l'admin. ` +
      `Il link è valido ${days} giorni e può essere usato una sola volta.\n\n${url}`,
    declinedSubject: (name) => `SongSetCentral: la tua richiesta per «${name}»`,
    declined: (name) => `La tua richiesta per l'organizzazione «${name}» è stata rifiutata.`,
    reason: "Motivo indicato dal gestore:",
  },
  es: {
    approvedSubject: (name) => `SongSetCentral: tu organización «${name}» está lista`,
    approvedAccount: (name) =>
      `Tu solicitud fue aprobada. La organización «${name}» ya existe y tú eres su admin.\n\n` +
      `Aparece en SongSetCentral tras la próxima sincronización, en «Ajustes → Organización y bandas».`,
    approvedGuest: (name, url, days) =>
      `Tu solicitud para la organización «${name}» fue aprobada.\n\n` +
      `Abre este enlace, crea tu cuenta y funda la organización; pasas a ser su admin. ` +
      `El enlace es válido durante ${days} días y solo se puede usar una vez.\n\n${url}`,
    declinedSubject: (name) => `SongSetCentral: tu solicitud para «${name}»`,
    declined: (name) => `Tu solicitud para la organización «${name}» fue rechazada.`,
    reason: "Motivo indicado por el operador:",
  },
  pt: {
    approvedSubject: (name) => `SongSetCentral: a tua organização «${name}» está criada`,
    approvedAccount: (name) =>
      `O teu pedido foi aprovado. A organização «${name}» já existe e tu és o admin.\n\n` +
      `Aparece no SongSetCentral após a próxima sincronização, em «Definições → Organização e bandas».`,
    approvedGuest: (name, url, days) =>
      `O teu pedido para a organização «${name}» foi aprovado.\n\n` +
      `Abre este link, cria a tua conta e funda a organização; passas a ser o admin. ` +
      `O link é válido durante ${days} dias e só pode ser usado uma vez.\n\n${url}`,
    declinedSubject: (name) => `SongSetCentral: o teu pedido para «${name}»`,
    declined: (name) => `O teu pedido para a organização «${name}» foi recusado.`,
    reason: "Motivo indicado pelo operador:",
  },
};

/// The language of a locale such as "de-CH" when the app has it, else "en".
function language(locale) {
  const code = String(locale || "").trim().toLowerCase().substring(0, 2);
  return TEXTS[code] ? code : "en";
}

function texts(locale) {
  return TEXTS[language(locale)];
}

module.exports = { language, texts };
