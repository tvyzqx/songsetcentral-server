# Emergenza

[Auf Deutsch](notfall.de.md) · [In English](notfall.en.md) · [En español](notfall.es.md) · [En français](notfall.fr.md) · [Installazione](installation.it.md) · [Funzionamento](betrieb.it.md) · [Trasloco](umzug.it.md)

> Traduzione fatta da un'IA a partire dall'originale tedesco; nessun madrelingua l'ha riletta. In caso di dubbio vale il [testo tedesco](notfall.de.md).

**Calma: ogni dispositivo ha una propria copia degli spartiti e continua a funzionare senza server.** Potete provare e suonare mentre risolvi il
problema. Non disinstallate le app.

Come iniziano i comandi nel tuo caso è indicato nella [tabella di Funzionamento](betrieb.it.md).

| Che cosa succede? | Che cosa fare |
|---|---|
| Nessuno raggiunge il server | 1. `diagnose`. 2. `logs` mostra gli ultimi messaggi. 3. Riavvia: `sudo systemctl restart songsetcentral` o `docker compose restart` |
| Dopo un aggiornamento qualcosa non va | `rollback` |
| È stato eliminato qualcosa di importante | Guarda prima nel cestino dell'app: per 30 giorni si può ripristinare |
| Non è nel cestino | [Ripristinare un backup](#ripristinare-un-backup) |
| Il computer è rotto o sparito | [Ricominciare con la copia](#il-computer-è-sparito) |
| «File del database danneggiato» o gli spartiti non si aprono | [Controllare i dati](#controllare-i-dati) |
| Il disco è pieno | [Liberare spazio](#il-disco-è-pieno) |
| Un estraneo conosce una password | [Proteggere l'account](#qualcuno-conosce-una-password) |

## Ripristinare un backup

1. `backups` mostra tutti i backup, anche quelli della seconda copia.
2. `backup prima` conserva lo stato attuale, anche se è rovinato.
3. `restore NOME`. Poi il server si riavvia.

Tutto ciò che è stato modificato dopo il backup manca allora sul server. I dispositivi riscaricano lo stato del server; le modifiche che un
dispositivo non aveva ancora inviato non vanno perse.

## Il computer è sparito

Ti servono la seconda copia e la sua [chiave](betrieb.it.md#backup).

1. [Installa](installation.it.md) su un nuovo computer, senza configurare.
2. Inserisci le impostazioni `SSC_BACKUP_DIR` o `SSC_BACKUP_S3_…` come prima e riavvia.
3. `backup-key set CHIAVE`
4. `backups` mostra le copie, `restore NOME` recupera la più recente.
5. Fai puntare l'indirizzo al nuovo computer, poi `diagnose`.

Se hai solo il file `….zip.ssc`: mettilo in una cartella, indicala come `SSC_BACKUP_DIR` e continua dal passo 3.

**Nessun backup?** Allora gli spartiti sono ancora sui dispositivi. Configura un nuovo server, e la persona con più brani li condivide di nuovo con
un gruppo. Fino ad allora non togliete nulla dall'app.

## Controllare i dati

`check` guarda se il database è integro, se i riferimenti sono giusti e se ogni file è ancora esattamente come è stato caricato. Non cambia
nulla.

`check repair` fa prima un backup e poi corregge ciò che si può correggere senza perdite: file che non appartengono a nulla, riferimenti che non
portano a nulla e file danneggiati di cui esiste un secondo esemplare integro. Ciò che resta è indicato nel messaggio: carica di nuovo questi
spartiti o ripristina un backup. File danneggiati fanno pensare a un disco che sta cedendo.

## Il disco è pieno

Finché non c'è posto, il server non accetta modifiche; leggere funziona ancora e non si rovina nulla. I dispositivi conservano le loro modifiche e
le inviano più tardi.

1. Elimina i vecchi backup che non ti servono (cartella `backups`), ma mai l'unico.
2. Svuota il cestino nell'app.
3. Riduci `SSC_BACKUP_KEEP` o usa un disco più grande.

## Qualcuno conosce una password

- **Di un membro:** cambia la password in `/account`. Così vengono disconnessi tutti gli altri dispositivi.
- **Di un admin:** lo stesso; poi guarda in «Registro» che cosa è stato cambiato e revoca gli inviti estranei.
- **Le credenziali del gestore:** imposta una nuova password come quando le hai [create](betrieb.it.md#pagina-del-gestore). Controlla in `/_/` se ci
  sono accessi estranei.
- **La chiave dei backup:** rinomina il file `backup.key` nella cartella `keys` e riavvia. La prossima copia riceve una nuova chiave. Le vecchie
  copie hanno ancora bisogno di quella vecchia; eliminale appena ce ne sono abbastanza di nuove.

Se dati dei membri sono finiti in mani estranee, forse devi segnalarlo entro 72 ore all'autorità per la protezione dei dati.

## Come sono cifrate le copie

Per esperti, nel caso un giorno questo programma non esista più. Il file inizia con la riga `SSCBACKUP1 <sale> <dimensione del blocco>`. Ogni riga
successiva è un blocco in Base64: 12 byte di nonce, contenuto, 16 byte di controllo, AES-256-GCM. La chiave di un blocco è HMAC-SHA256 con la chiave
dei backup (maiuscole e cifre, senza trattini) sul testo `SSCBACKUP1:<sale>:<numero da 0>:<more o last>`, con il bit più alto di ciascuno dei
32 byte azzerato. Uniti, i blocchi formano un normale file ZIP con `data.db` (SQLite) e la cartella `storage`.
