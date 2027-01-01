# Funzionamento del server

[Auf Deutsch](betrieb.de.md) · [In English](betrieb.en.md) · [En español](betrieb.es.md) · [En français](betrieb.fr.md) · [Installazione](installation.it.md) · [Trasloco](umzug.it.md) · [Emergenza](notfall.it.md)

> Traduzione fatta da un'IA a partire dall'originale tedesco; nessun madrelingua l'ha riletta. In caso di dubbio vale il [testo tedesco](betrieb.de.md).

Una volta configurato, il server ha bisogno di poco: ogni tanto un'occhiata alla pagina del gestore e un aggiornamento.

In questa guida, davanti a ogni comando va ciò che corrisponde alla tua installazione:

| | Così inizia ogni comando | Esempio |
|---|---|---|
| Linux | `sudo songsetcentral` | `sudo songsetcentral diagnose` |
| Docker | `./zentrale.sh` (metti il [file](../../install/zentrale.sh) accanto al file Compose) | `./zentrale.sh diagnose` |
| Mac | `"./Start Songvelope.command"` | `"./Start Songvelope.command" diagnose` |
| Windows | `"Start Songvelope.bat"` | `"Start Songvelope.bat" diagnose` |

## Pagina del gestore

Apri `https://il-tuo-indirizzo/operator`. Lì amministri tutto il server:

| Sezione | Che cosa si può fare |
|---|---|
| Panoramica | numeri, e ciò che richiede la tua attenzione |
| Organizzazioni | creare, rinominare, limitare lo spazio, cambiare ruoli, chiudere, recuperare, eliminare definitivamente |
| Account | cercare, vedere chi ha quale ruolo e dove, link per una nuova password |
| Regole | librerie private, Cantare insieme, copia di brani, conferma dei nuovi account per e-mail |
| Aspetti legali | note legali, privacy e condizioni d'uso, con modelli ([indicazioni](rechtliches.it.md)); chi ha accettato quale testo e quando |
| Segnalazioni | bloccare, sbloccare o eliminare i contenuti segnalati |
| Funzionamento | controllo, backup, spazio su disco, e-mail, errori |

Vedi nomi, indirizzi e-mail, ruoli e numeri, ma nessun titolo di brano, testo, spartito o data; solo per una segnalazione il titolo segnalato. Le
librerie private compaiono solo come numero. Ciò che cambi in un'organizzazione compare nel suo registro come «Gestore del server».

Le credenziali sono a parte, non è il tuo account Songvelope. Si creano una volta:

- Linux: `sudo songsetcentral admin TUA@MAIL`
- Docker: `docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert TUA@MAIL PASSWORD`

Con queste credenziali si entra anche nell'amministrazione del database. Usa una password lunga e non darla a nessuno.

## Organizzazioni

Un'organizzazione è un'associazione, una scuola o semplicemente una band. Un server può averne quante vuoi; non vedono nulla l'una dell'altra.

- **Creare:** inserisci il nome e scegli chi la amministra: qualcuno con un account su questo server oppure un link d'invito. Chi lo apre diventa
  admin. Funziona una volta sola e vale 7 giorni.
- **Gruppi e persone** li organizzano gli admin nell'app, in «Gruppi» → nome dell'organizzazione.
- **Chiudere** toglie l'accesso a tutti i membri. Per 30 giorni si può recuperare tutto, poi il server lo elimina definitivamente. **Elimina subito
  definitivamente** richiede il nome dell'organizzazione. Gli account restano sempre.
- Un'organizzazione mantiene sempre almeno un admin.

Se ognuno può creare da solo un account e un'organizzazione lo stabilisce `SSC_REGISTRATION` (vedi le impostazioni).

## Copiare brani nella propria libreria

I membri possono copiare per sé i brani dei loro gruppi e tenerli quando se ne vanno? Decidono tre livelli; vince quello più in alto:

| Chi | Scelta |
|---|---|
| Gestore, in «Regole» | decidono le organizzazioni e i gruppi (predefinito), consentito ovunque, non consentito da nessuna parte |
| Organizzazione, nell'app in «Regole» | ogni gruppo decide (predefinito), consentito ovunque, non consentito da nessuna parte |
| Gruppo, nelle impostazioni del gruppo | sì, no, o secondo il tipo: le band sì, gli altri no. Qui i responsabili possono sempre |

«Da nessuna parte» vale anche per i responsabili. L'app rispetta questa scelta; le versioni più vecchie conoscono solo l'impostazione del gruppo.
Tecnicamente una copia non si può impedire: chi vede un brano può anche esportarlo.

## Librerie private

Con queste una persona sincronizza i propri brani tra i suoi dispositivi. Gli altri non li vedono, neanche gli admin delle sue organizzazioni. Non
sono cifrate: chi amministra il database può tecnicamente guardarci dentro.

Nella pagina del gestore scegli chi può farlo:

| Livello | Effetto |
|---|---|
| Nessuno (predefinito) | nessuna libreria privata |
| Chiunque abbia un account | tutti possono attivarla per sé |
| Ogni organizzazione decide | gli admin la consentono ai loro membri nell'app; all'inizio è disattivata. Basta che un'organizzazione lo consenta |

La attiva sempre la persona stessa. Lo spazio per persona lo stabilisci tu; il valore predefinito è 1 GB.

Se il permesso viene meno, la libreria si può ancora leggere e sincronizzare per 30 giorni, poi il server la elimina. Sui dispositivi resta tutto.
Con **Elimina subito** non aspetti questo termine. I vecchi backup del server contengono ancora i brani finché non vengono eliminati a loro volta.

## Cantare insieme

I responsabili e chi pianifica possono condividere una scaletta per 24 ore al massimo. Gli ospiti scansionano un codice QR e leggono i testi nel
browser, senza app e senza account. In `/operator` stabilisci chi può farlo: nessuno (predefinito), chi pianifica le scalette, oppure decide ogni
organizzazione. «Nessuno» termina subito le condivisioni in corso.

**Solo in ambito privato.** I testi sono per lo più protetti, e questa opzione non dà a nessuno diritti su di essi. Completa il tuo testo sulla
privacy prima che altri usino la funzione. Gli ospiti devono poter raggiungere il server: se è disponibile solo nel Wi-Fi, hanno bisogno di quel
Wi-Fi.

## Controllare che cosa non va

**Controlla ora** nella pagina del gestore o il comando `diagnose` verificano indirizzo, https, proxy, file grandi, tempo reale, e-mail, permessi di
scrittura, spazio e ora. Per ogni problema trovato è indicato che cosa fare.

![Il controllo con tre note e le loro soluzioni](bilder/pruefung-it.png)

## Backup

Ogni notte alle 3 viene fatto un backup; restano gli ultimi 14. **Si trova sullo stesso computer.** Imposta perciò una seconda copia altrove:

**Cartella**, per esempio quella montata di un NAS o un disco USB:

```
SSC_BACKUP_DIR=/mnt/nas/songsetcentral
```

Con Docker attiva anche la riga in `volumes` nel file Compose. Il server deve poter scrivere nella cartella.
Linux: `sudo chown songsetcentral: CARTELLA`, e il servizio ha bisogno del permesso:
`sudo systemctl edit songsetcentral`, e dentro `[Service]` e `ReadWritePaths=CARTELLA`.

**Spazio online (S3)**, per esempio presso Hetzner, Backblaze o su un secondo NAS:

```
SSC_BACKUP_S3_ENDPOINT=https://s3.example.org
SSC_BACKUP_S3_BUCKET=mio-bucket
SSC_BACKUP_S3_KEY=…
SSC_BACKUP_S3_SECRET=…
```

Si possono usare anche entrambi. Se una copia non riesce, il server riprova ogni ora e lo mostra nella pagina del gestore.

**La chiave.** Le copie sono cifrate. Il server crea la chiave con la prima copia. Mostrala con `backup-key` e annotala, meglio se su carta o in un
gestore di password. **Senza di essa le copie non valgono nulla, e sulle copie stesse non c'è.**

**La prova.** Ogni domenica il server ripristina l'ultimo backup in una cartella vuota, dalla seconda copia se c'è, e controlla tutto. Per farlo
subito: **Prova il ripristino** o `trial-restore`.

![I backup nella pagina del gestore](bilder/sicherungen-it.png)

## Aggiornare e tornare indietro

| | Nuova versione | Ritorno alla versione precedente |
|---|---|---|
| Linux | `sudo songsetcentral update` | `sudo songsetcentral rollback` |
| Docker | `./zentrale.sh update` | `./zentrale.sh rollback` |
| Mac, Windows | scarica il nuovo pacchetto, chiudi il vecchio server, avvia il nuovo | ripristina il backup `before_update_…`, poi avvia il vecchio pacchetto |

Prima di ogni aggiornamento il server fa un backup da solo. `rollback` riporta programma e dati allo stato precedente all'aggiornamento. **Ciò che è
stato modificato da allora manca sul server.** Resta nel backup `before_rollback_…`, e sui dispositivi restano le modifiche non ancora inviate.

## Account

- **Pagina dell'account** per tutti: `https://il-tuo-indirizzo/account`. Lì ognuno cambia la password, disconnette tutti i dispositivi e scarica i
  propri dati come ZIP.
- **Password dimenticata, ma nessun invio di e-mail:** `password-link INDIRIZZO` mostra un link che vale 30 minuti. Dallo solo a questa persona.
- **Impostare una casella:** `/operator` → Funzionamento → E-mail. Server di posta, porta, nome utente, password e mittente te li dà il tuo
  fornitore. Viene salvato solo se parte un'e-mail di prova per te. La pagina non mostra mai più la password.
- **Confermare i nuovi account:** con una casella le nuove persone ricevono un link per e-mail. Nella pagina che si apre leggono le tue condizioni
  d'uso e le accettano; solo allora possono accedere. Gli account esistenti non sono interessati. Se a qualcuno non arriva l'e-mail, aiuta
  `password-link INDIRIZZO`; la nuova password conferma anche l'indirizzo. Le app precedenti alla 0.1.17 non spiegano l'attesa dell'e-mail. Per
  disattivare: `/operator` → Regole.
- **Provare l'e-mail:** `test-mail TUA@MAIL` o il pulsante nella pagina del gestore. Se il server di posta non accetta un messaggio, il server
  riprova per un giorno.

## Amministrare un'organizzazione

Nell'app, anche nel browser, in «Gruppi» → nome dell'organizzazione: gruppi, persone e i loro ruoli, inviti, regole, spazio, registro e chiusura
dell'organizzazione.

Nella pagina dell'account gli admin vedono anche la loro organizzazione, i responsabili il loro gruppo:

- creare **inviti** con scadenza e numero massimo, vederli, revocarli
- **spazio** per gruppo
- **registro:** chi ha cambiato ruoli, invitato, rimosso o eliminato. Dopo 90 giorni viene cancellato
- **accesso per il proprio sito web:** vedi sotto

![L'amministrazione con inviti e registro](bilder/verwaltung-it.png)

## Date sul proprio sito web

Un admin attiva l'accesso, e i responsabili creano una chiave per date, scalette o titoli dei brani. Con questa il server non fornisce mai testi,
spartiti, note o nomi di persone. Esempio:

```html
<ul id="date"></ul>
<script>
  fetch("https://il-tuo-indirizzo/api/ssc/read/events", { headers: { "X-SSC-Key": "ssc_…" } })
    .then((r) => r.json())
    .then(({ items }) => {
      for (const t of items) {
        const li = document.createElement("li");
        li.textContent = new Date(t.starts_at).toLocaleString("it-IT") + " " + t.title + ", " + t.location;
        document.getElementById("date").append(li);
      }
    });
</script>
```

La chiave si trova allora nel codice sorgente del tuo sito. Va bene così, perché dà accesso solo a informazioni che potrebbero stare anche su un
manifesto. Se non la vuoi più, revocala.

## Risparmiare spazio

I file uguali occupano spazio una volta sola; ci pensa il server ogni notte (subito: `dedupe`). Ciò che viene eliminato resta 30 giorni nel cestino.

## Impostazioni di funzionamento

Dove si trovano lo dice l'[installazione](installation.it.md#7-impostazioni).

| Impostazione | Significato | Predefinito |
|---|---|---|
| `SSC_BACKUP_DIR` | cartella per la seconda copia | niente |
| `SSC_BACKUP_S3_ENDPOINT`, `_BUCKET`, `_KEY`, `_SECRET`, `_REGION`, `_PREFIX` | spazio online per la seconda copia | niente |
| `SSC_BACKUP_COPY_KEEP` | quante copie restano per ogni destinazione | `30` |
| `SSC_BACKUP_ENCRYPT` | `off` disattiva la cifratura delle copie | `on` |
| `SSC_BACKUP_KEY` | chiave propria invece di quella creata, almeno 16 caratteri | viene creata |
| `SSC_BACKUP_TEST_CRON` | momento della prova, `off` la disattiva | `41 4 * * 0` |
| `SSC_AUDIT_DAYS` | per quanti giorni resta il registro, `0` non ne scrive nessuno | `90` |
| `SSC_LANG` | lingua dei comandi: `de`, `en`, `es`, `fr` o `it` | quella del sistema |
