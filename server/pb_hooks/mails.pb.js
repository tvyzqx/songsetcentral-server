/// <reference path="../pb_data/types.d.ts" />

// Mails about an account: texts, another try, and what the operator sees of
// it; the logic is in lib/mails.js.

onMailerRecordPasswordResetSend((e) => require(`${__hooks}/lib/mails.js`).send(e, "passwordReset"), "users");
onMailerRecordVerificationSend((e) => require(`${__hooks}/lib/mails.js`).send(e, "verification"), "users");
onMailerRecordAuthAlertSend((e) => require(`${__hooks}/lib/mails.js`).send(e, "authAlert"), "users");

onMailerSend((e) => require(`${__hooks}/lib/mails.js`).track(e));

// The language of the person who asks for the mail.
onRecordRequestPasswordResetRequest((e) => {
  require(`${__hooks}/lib/mails.js`).rememberLanguage(e);
  e.next();
}, "users");
onRecordRequestVerificationRequest((e) => {
  require(`${__hooks}/lib/mails.js`).rememberLanguage(e);
  e.next();
}, "users");
onRecordAuthRequest((e) => {
  require(`${__hooks}/lib/mails.js`).rememberLanguage(e);
  e.next();
}, "users");

cronAdd("ssc_mail_retry", "* * * * *", () => {
  require(`${__hooks}/lib/mails.js`).retry($app);
});
