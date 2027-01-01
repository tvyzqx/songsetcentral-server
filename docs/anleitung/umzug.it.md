# Trasferire il server

[Auf Deutsch](umzug.de.md) · [In English](umzug.en.md) · [En español](umzug.es.md) · [En français](umzug.fr.md) · [Installazione](installation.it.md) · [Funzionamento](betrieb.it.md) · [Emergenza](notfall.it.md)

> Traduzione fatta da un'IA a partire dall'originale tedesco; nessun madrelingua l'ha riletta. In caso di dubbio vale il [testo tedesco](umzug.de.md).

| Che cosa si trasferisce? | Strada |
|---|---|
| L'intero server su un nuovo computer | [Portare con sé il backup](#lintero-server) |
| Solo un'associazione, una scuola o una band su un altro server | [Trasferire l'organizzazione](#una-singola-organizzazione) |

Come iniziano i comandi nel tuo caso è indicato nella [tabella di Funzionamento](betrieb.it.md).

## L'intero server

Si trasferiscono anche account, password, gruppi, spartiti e date.

1. **Vecchio:** `backup umzug`. Poi chiudi il vecchio server, così nessuno cambia più nulla.
2. Copia il file `umzug.zip` dalla cartella `backups` sul nuovo computer. Non è cifrato e contiene tutto.
3. **Nuovo:** [installa](installation.it.md), ma **non configurare nulla**.
4. **Nuovo:** `restore umzug.zip`, con il percorso del file. Mac e Windows: metti il file nella cartella `backups`, poi `restore umzug`.
5. Fai puntare l'indirizzo al nuovo computer (dominio o router). Se è nuovo: `address https://nuovo-indirizzo`.
6. Avvia `diagnose` e controlla nell'app che ci sia tutto.

Se l'indirizzo resta lo stesso, gli altri non si accorgono di nulla; i loro dispositivi riscaricano una volta i dati alla prossima
sincronizzazione. Se è nuovo, tutti collegano di nuovo la loro app con il nuovo indirizzo e lo stesso account.

**Se hai impostato una seconda copia**, i passi 1 e 2 non servono: inserisci sul nuovo computer le stesse impostazioni `SSC_BACKUP_…`, riporta
la chiave (`backup-key set CHIAVE`), guarda con `backups` e ripristina con `restore NOME`.

La cartella `keys` non si trasferisce. Perciò i vecchi link d'invito non si possono più mostrare; quelli già inviati restano validi.

## Una singola organizzazione

Lo fanno insieme i gestori dei due server. Entrambi dovrebbero avere la stessa versione.

1. **Vecchio:** `org-export "Nome dell'organizzazione"`. Il messaggio indica il file. Con `without-private` alla fine restano fuori le note
   personali e i file PDF dei membri.
2. Consegna il file in modo sicuro. Contiene tutti gli spartiti e i nomi e gli indirizzi e-mail dei membri, ma nessuna password.
3. **Nuovo:** `org-import /percorso/del/file.tar`. Riesce tutto o niente; ciò che c'è già non viene toccato.
4. Tutti i membri collegano la loro app al nuovo server. Chi lì non aveva ancora un account sceglie la password con «Password dimenticata?». Senza
   invio di e-mail il gestore crea il link: `password-link INDIRIZZO`.
5. Solo quando c'è tutto: chiudi l'organizzazione sul vecchio server.

Se per un indirizzo esiste già un account mai confermato, l'importazione si ferma e lo indica. Se sai che è la stessa persona, ripetila con
`link-accounts` alla fine.

Non sono compresi: password, inviti, chiavi per siti web e il registro.

Con Docker i file esportati e i backup si trovano nel volume. Così si estraggono:
`docker compose cp songsetcentral:/songsetcentral/pb_data/backups/FILE .`
