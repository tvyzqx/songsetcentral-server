# Installare un proprio server

[Auf Deutsch](installation.de.md) · [In English](installation.en.md) · [En español](installation.es.md) · [En français](installation.fr.md) · [Funzionamento](betrieb.it.md) · [Trasloco](umzug.it.md) · [Emergenza](notfall.it.md)

> Traduzione fatta da un'IA a partire dall'originale tedesco; nessun madrelingua l'ha riletta. In caso di dubbio vale il [testo tedesco](installation.de.md).

Il server collega le app Songvelope della tua band, del tuo coro o della tua associazione. Gira sul tuo computer o sul tuo server.
L'app funziona completamente anche senza; ti serve solo per condividere.

## 1. Quale strada va bene per te?

| Hai … | Usa | Adatto per |
|---|---|---|
| un NAS Synology, QNAP o altro, oppure già Docker | [Docker](#docker) | uso continuo |
| un computer Linux, un Raspberry Pi (64 bit) o un server a noleggio | [Linux](#linux) | uso continuo |
| solo il tuo Mac o PC Windows | [Mac](#mac) / [Windows](#windows) | provare, un piccolo gruppo |

Il computer deve essere acceso perché gli altri possano sincronizzare. Se è spento, tutte le app continuano a funzionare e sincronizzano
più tardi. Spazio: circa 100 MB più i vostri spartiti. Memoria: 256 MB bastano per piccoli gruppi.

## 2. Da dove devono raggiungerlo gli altri?

| Strada | Che cosa ti serve | Risultato |
|---|---|---|
| **Solo nel proprio Wi-Fi** | niente | `http://192.168.…:8090`. Fuori casa non si sincronizza; succede appena tutti sono di nuovo nel Wi-Fi. Senza https qualcuno nello stesso Wi-Fi può leggere i dati. |
| **Dominio proprio** | un dominio che punta al computer e le porte 80 e 443 aperte | `https://chor.example.org`. Il certificato arriva automaticamente. |
| **Tunnel** (ad es. Cloudflare Tunnel) | un account presso il fornitore e un dominio | https senza porte aperte. Il fornitore può tecnicamente leggere i dati. |
| **Rete privata** (ad es. Tailscale) | l'app del fornitore su ogni dispositivo | raggiungibile ovunque, niente è aperto su internet |

Non aprire **mai** la porta 8090 direttamente su internet: le password viaggerebbero non cifrate. Per questo l'app si rifiuta di usare un
indirizzo pubblico senza https.

## 3. Installare

### Docker

1. Crea una cartella e salvaci [`docker-compose.yml`](../../install/docker-compose.yml) e
   [`zentrale.sh`](../../install/zentrale.sh) (per un NAS: [questo file Compose](../../install/beispiele/nas/docker-compose.yml)).
2. Avvia: `docker compose up -d`
3. Mostra il codice monouso: `docker compose logs songsetcentral`

Con un dominio tuo usa invece [`docker-compose.https.yml`](../../install/docker-compose.https.yml):

```bash
echo "SSC_DOMAIN=chor.example.org" > .env
docker compose -f docker-compose.https.yml up -d
```

### Linux

Un solo comando (Debian, Ubuntu, Raspberry Pi OS a 64 bit, Fedora e altri con systemd):

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash
```

Con un dominio tuo e https automatico:

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash -s -- --domain chor.example.org
```

Se davanti c'è già un server web, usa `--proxy` (vedi [Proxy inverso](#proxy-inverso-o-tunnel)). Alla fine lo script mostra l'indirizzo e
il codice monouso; più tardi li mostra `sudo songsetcentral setup`.
Lo script parla tedesco su un sistema in tedesco, altrimenti inglese. Ciò che dice il server stesso (`diagnose`, `check`) c'è anche in
italiano, spagnolo e francese. `SSC_LANG=it` stabilisce la lingua.

### Mac

1. Scarica `songsetcentral-server-…-macos-arm64.tar.gz` (Mac più vecchi con Intel: `amd64`) e apri il file.
2. Fai doppio clic su `Start Songvelope.command`. La prima volta macOS lo blocca, perché il programma non è registrato presso Apple: apri
   **Impostazioni di Sistema → Privacy e sicurezza** e fai clic su **Apri comunque**.
3. Una finestra mostra l'indirizzo e il codice, e il browser apre la configurazione.

Il server funziona finché la finestra resta aperta.

### Windows

1. Scarica `songsetcentral-server-…-windows-amd64.zip`, fai clic destro sul file e scegli **Estrai tutto**.
2. Fai doppio clic su `Start Songvelope.bat`. Se Windows avvisa di un'app sconosciuta, fai clic su **Ulteriori informazioni → Esegui
   comunque**. Alla domanda del firewall consenti le **reti private**.
3. Una finestra mostra l'indirizzo e il codice, e il browser apre la configurazione.

Il server funziona finché la finestra resta aperta.

## 4. Configurare

1. Apri l'indirizzo mostrato, per esempio `http://192.168.1.20:8090/setup`.
2. Inserisci il codice monouso, poi il nome della vostra organizzazione, il primo gruppo e il tuo account.
3. Invia il link d'invito agli altri o mostra loro il codice QR.

![La pagina di configurazione](bilder/setup-it.png)

Collega la tua app in **Impostazioni → Collega un server** con lo stesso indirizzo e il tuo account.

Nel proprio Wi-Fi: dai al computer un indirizzo fisso nel router. Se cambia comunque, adattalo con il comando `address` (vedi sotto); gli
altri collegano poi la loro app al nuovo indirizzo.

## 5. Fare backup e ripristinarli

Ogni notte alle 3 viene fatto un backup con tutti i dati e i file; restano gli ultimi 14. Se di notte il computer è spento, fai il backup a
mano. Prima di ogni aggiornamento il server fa un backup da solo.

**Imposta una seconda copia su un altro dispositivo.** Altrimenti, se il computer si rompe, vanno persi anche i backup.
Con `SSC_BACKUP_DIR` (cartella) o `SSC_BACKUP_S3_…` (spazio online) il server lo fa da solo, in forma cifrata: vedi
[Funzionamento](betrieb.it.md#backup). Un backup contiene tutti gli spartiti e gli account; conservalo in un luogo sicuro.

| | Backup subito | Ripristino | Cartella `backups` in |
|---|---|---|---|
| Linux | `sudo songsetcentral backup` | `sudo songsetcentral restore NOME` | `/var/lib/songsetcentral/pb_data` |
| Docker | `./zentrale.sh backup` | `./zentrale.sh restore NOME` | Volume `data`; per estrarla: `docker compose cp songsetcentral:/songsetcentral/pb_data/backups .` |
| Mac (Terminale, nella cartella del server) | `"./Start Songvelope.command" backup` | Chiudi il server, poi `"./Start Songvelope.command" restore NOME` | `~/Library/Application Support/SongSetCentral-Zentrale/pb_data` |
| Windows | `"Start Songvelope.bat" backup` | Chiudi il server, poi `Restore backup.bat` | `%LOCALAPPDATA%\SongSetCentral-Zentrale\pb_data` |

Trasloco su un nuovo computer: [guida a parte](umzug.it.md). Se qualcosa è rotto: [Emergenza](notfall.it.md).

## 6. Aggiornare

- **Linux:** `sudo songsetcentral update`
- **Docker:** `./zentrale.sh update`
- **Mac, Windows:** scarica il nuovo pacchetto, chiudi il vecchio server, avvia il nuovo. I dati sono separati e restano.

Se qualcosa va storto, `sudo songsetcentral rollback` o `./zentrale.sh rollback` riporta la vecchia versione con i suoi dati.
Mac e Windows: ripristina il backup `before_update_…`, poi avvia il vecchio pacchetto.

## 7. Impostazioni

Linux: `/etc/songsetcentral/songsetcentral.env`, poi `sudo systemctl restart songsetcentral`. Docker: file `.env` accanto al file Compose,
poi `docker compose up -d`. Mac e Windows: file `settings.env` nella cartella dei dati.

| Impostazione | Significato | Predefinito |
|---|---|---|
| `SSC_URL` | indirizzo pubblico per i link d'invito | quello della configurazione |
| `SSC_SMTP_HOST`, `SSC_SMTP_PORT`, `SSC_SMTP_USER`, `SSC_SMTP_PASSWORD`, `SSC_MAIL_FROM` | casella per inviare e-mail; è più semplice in `/operator` → Funzionamento. Se è indicata qui, vale solo questa | niente |
| `SSC_EMAIL_VERIFICATION` | Vuoto: i nuovi account confermano l'indirizzo con un link appena c'è una casella; si disattiva in `/operator` → Regole. `off`: mai. `required`: anche tutti gli account esistenti | vuoto |
| `SSC_IMPRINT_URL`, `SSC_PRIVACY_URL`, `SSC_TERMS_URL` | indirizzi delle tue note legali, del tuo testo sulla privacy e delle tue condizioni d'uso, se non li scrivi in `/operator` | niente |
| `SSC_REGISTRATION` | `invite_only`: account solo su invito. `open`: chiunque può crearne uno | `invite_only` |
| `SSC_ORG_STORAGE_LIMIT_MB` | spazio per organizzazione, `off` senza limite | `1024` |
| `SSC_BACKUP_CRON`, `SSC_BACKUP_KEEP` | ora e numero dei backup, `off` li disattiva | `0 3 * * *`, `14` |
| `SSC_TRUSTED_PROXY_HEADER` | intestazione in cui il tuo proxy indica l'indirizzo dei visitatori | `none` |
| `SSC_BACKUP_DIR`, `SSC_BACKUP_S3_…` e altre | seconda copia, prova, registro: vedi [Funzionamento](betrieb.it.md#impostazioni-di-funzionamento) | niente |
| `SSC_LOG_DAYS` | per quanti giorni restano i registri di accesso con indirizzi IP | `7` |

Con Docker il file Compose trasmette solo le impostazioni che contiene. Aggiungine altre lì, in `environment`. La password della posta è
conservata non cifrata nel database e nei backup. `SSC_SETTINGS_KEY` (esattamente 32 caratteri) la cifra; **senza questa chiave un backup non
si può più ripristinare.** Conservala a parte.

## Proxy inverso o tunnel

Il server ascolta allora solo su `127.0.0.1:8090` (Linux: `--proxy`, Docker: `SSC_LISTEN=127.0.0.1`). Il proxy deve offrire https, lasciar
passare file fino a 25 MB e impostare da sé l'indirizzo dei visitatori.

Esempi pronti con Docker, ciascuno in una cartella: [Caddy](../../install/beispiele/caddy) (il più semplice, https automatico),
[nginx](../../install/beispiele/nginx) (con un certificato proprio), [Traefik](../../install/beispiele/traefik).
Se tutto è giusto lo controlla poi il comando `diagnose`. Per un proxy già esistente:

```text
# Caddyfile, con SSC_TRUSTED_PROXY_HEADER=X-Forwarded-For
chor.example.org {
	reverse_proxy 127.0.0.1:8090
}
```

```nginx
# nginx, con SSC_TRUSTED_PROXY_HEADER=X-Real-IP
location / {
    proxy_pass http://127.0.0.1:8090;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    client_max_body_size 25m;
    proxy_buffering off;          # le modifiche arrivano subito
    proxy_read_timeout 360s;
}
```

Cloudflare Tunnel: destinazione `http://127.0.0.1:8090`, con `SSC_TRUSTED_PROXY_HEADER=CF-Connecting-IP`. Nella configurazione inserisci
l'indirizzo pubblico `https://…`.

## Se qualcosa non funziona

| Problema | Soluzione |
|---|---|
| Altri dispositivi non raggiungono l'indirizzo | Stesso Wi-Fi (non quello per gli ospiti)? Firewall del computer: consenti la porta 8090 nella rete privata. iPhone: attiva **Impostazioni → App → Songvelope → Rete locale**. |
| Il link d'invito inizia con `127.0.0.1` | Nella configurazione c'era l'indirizzo sbagliato. Linux: `sudo songsetcentral address http://192.168.1.20:8090`. Docker: imposta `SSC_URL`. Mac/Windows: `… address http://…` e riavvia. |
| Codice smarrito | Compare nel registro a ogni avvio, finché il server non è configurato. |
| Password dimenticata, nessun invio di e-mail | `sudo songsetcentral password-link INDIRIZZO` o `./zentrale.sh password-link INDIRIZZO` mostra un link con cui la persona sceglie una nuova password. |
| Qualcos'altro non va | `sudo songsetcentral diagnose` o `./zentrale.sh diagnose` controlla tutto e dice che cosa fare. |
| Il certificato non arriva | Il dominio punta al computer? Le porte 80 e 443 sono inoltrate nel router? |

## Spartiti e diritti

Condividi solo spartiti che potete condividere: musica di pubblico dominio, arrangiamenti vostri o spartiti con un permesso. Chi gestisce il
server è responsabile dei contenuti e dei dati personali dei membri. Leggi le [indicazioni per i gestori](rechtliches.it.md) prima che altri
partecipino.
