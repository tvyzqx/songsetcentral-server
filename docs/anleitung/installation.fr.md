# Installer son propre serveur

[Auf Deutsch](installation.de.md) · [In English](installation.en.md) · [En español](installation.es.md) · [In italiano](installation.it.md) · [Fonctionnement](betrieb.fr.md) · [Déménagement](umzug.fr.md) · [Urgence](notfall.fr.md)

> Traduction faite par une IA à partir de l'original allemand ; aucun locuteur natif ne l'a relue. En cas de doute, le [texte allemand](installation.de.md) fait foi.

Le serveur relie les applications Songvelope de votre groupe, de votre chœur ou de votre association. Il tourne sur votre propre
ordinateur ou serveur. L'application fonctionne aussi entièrement sans lui ; vous n'en avez besoin que pour partager.

## 1. Quelle solution vous convient ?

| Vous avez … | Prenez | Convient pour |
|---|---|---|
| un NAS Synology, QNAP ou autre, ou déjà Docker | [Docker](#docker) | un usage permanent |
| un ordinateur sous Linux, un Raspberry Pi (64 bits) ou un serveur loué | [Linux](#linux) | un usage permanent |
| seulement votre Mac ou PC Windows | [Mac](#mac) / [Windows](#windows) | essayer, un petit groupe |

L'ordinateur doit être allumé pour que les autres puissent synchroniser. S'il est éteint, toutes les applications continuent de
fonctionner et synchronisent plus tard. Espace : environ 100 Mo plus vos partitions. Mémoire : 256 Mo suffisent pour de petits groupes.

## 2. D'où les autres doivent-ils le joindre ?

| Solution | Ce qu'il vous faut | Résultat |
|---|---|---|
| **Seulement dans votre wifi** | rien | `http://192.168.…:8090`. Ailleurs, la synchronisation ne marche pas ; elle se fait dès que tous sont de retour dans le wifi. Sans https, quelqu'un dans le même wifi peut lire les échanges. |
| **Votre propre domaine** | un domaine qui pointe vers l'ordinateur et les ports 80 et 443 ouverts | `https://chor.example.org`. Le certificat arrive automatiquement. |
| **Tunnel** (p. ex. Cloudflare Tunnel) | un compte chez le fournisseur et un domaine | https sans ports ouverts. Le fournisseur peut techniquement lire les données. |
| **Réseau privé** (p. ex. Tailscale) | l'application du fournisseur sur chaque appareil | joignable de partout, rien n'est ouvert sur internet |

N'ouvrez **jamais** le port 8090 directement sur internet : les mots de passe circuleraient sans chiffrement. C'est pourquoi l'application
refuse une adresse publique sans https.

## 3. Installer

### Docker

1. Créez un dossier et enregistrez-y [`docker-compose.yml`](../../install/docker-compose.yml) et
   [`zentrale.sh`](../../install/zentrale.sh) (pour un NAS : [ce fichier Compose](../../install/beispiele/nas/docker-compose.yml)).
2. Démarrez : `docker compose up -d`
3. Affichez le code à usage unique : `docker compose logs songsetcentral`

Avec votre propre domaine, prenez plutôt [`docker-compose.https.yml`](../../install/docker-compose.https.yml) :

```bash
echo "SSC_DOMAIN=chor.example.org" > .env
docker compose -f docker-compose.https.yml up -d
```

### Linux

Une seule commande (Debian, Ubuntu, Raspberry Pi OS 64 bits, Fedora et d'autres avec systemd) :

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash
```

Avec votre propre domaine et https automatique :

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash -s -- --domain chor.example.org
```

S'il y a déjà un serveur web devant, prenez `--proxy` (voir [Proxy inverse](#proxy-inverse-ou-tunnel)). À la fin, le script affiche
l'adresse et le code à usage unique ; plus tard, `sudo songsetcentral setup` les affiche.
Le script parle allemand sur un système en allemand, sinon anglais. Ce que dit le serveur lui-même (`diagnose`, `check`) existe aussi en
français, en espagnol et en italien. `SSC_LANG=fr` fixe la langue.

### Mac

1. Téléchargez `songsetcentral-server-…-macos-arm64.tar.gz` (anciens Mac avec Intel : `amd64`) et ouvrez le fichier.
2. Double-cliquez sur `Start Songvelope.command`. La première fois, macOS le bloque parce que le programme n'est pas enregistré chez
   Apple : ouvrez **Réglages Système → Confidentialité et sécurité** et cliquez sur **Ouvrir quand même**.
3. Une fenêtre affiche l'adresse et le code, et le navigateur ouvre la configuration.

Le serveur fonctionne tant que la fenêtre est ouverte.

### Windows

1. Téléchargez `songsetcentral-server-…-windows-amd64.zip`, faites un clic droit dessus et choisissez **Extraire tout**.
2. Double-cliquez sur `Start Songvelope.bat`. Si Windows met en garde contre une application inconnue, cliquez sur **Informations
   complémentaires → Exécuter quand même**. À la question du pare-feu, autorisez les **réseaux privés**.
3. Une fenêtre affiche l'adresse et le code, et le navigateur ouvre la configuration.

Le serveur fonctionne tant que la fenêtre est ouverte.

## 4. Configurer

1. Ouvrez l'adresse affichée, par exemple `http://192.168.1.20:8090/setup`.
2. Saisissez le code à usage unique, puis le nom de votre organisation, le premier groupe et votre compte.
3. Envoyez le lien d'invitation aux autres ou montrez-leur le code QR.

![La page de configuration](bilder/setup-fr.png)

Connectez votre propre application sous **Réglages → Connecter un serveur** avec la même adresse et votre compte.

Dans votre wifi : donnez à l'ordinateur une adresse fixe dans le routeur. Si elle change quand même, adaptez-la avec la commande `address`
(voir plus bas) ; les autres connectent alors leur application à la nouvelle adresse.

## 5. Sauvegarder et restaurer

Chaque nuit à 3 heures, une sauvegarde de toutes les données et de tous les fichiers est faite ; les 14 dernières sont conservées. Si
l'ordinateur est éteint la nuit, sauvegardez à la main. Avant chaque mise à jour, le serveur sauvegarde de lui-même.

**Configurez une deuxième copie sur un autre appareil.** Sinon, si l'ordinateur tombe en panne, les sauvegardes sont perdues aussi.
Avec `SSC_BACKUP_DIR` (dossier) ou `SSC_BACKUP_S3_…` (stockage en ligne), le serveur s'en charge lui-même, avec chiffrement : voir
[Fonctionnement](betrieb.fr.md#sauvegardes). Une sauvegarde contient toutes les partitions et tous les comptes ; gardez-la en lieu sûr.

| | Sauvegarder maintenant | Restaurer | Dossier `backups` dans |
|---|---|---|---|
| Linux | `sudo songsetcentral backup` | `sudo songsetcentral restore NOM` | `/var/lib/songsetcentral/pb_data` |
| Docker | `./zentrale.sh backup` | `./zentrale.sh restore NOM` | Volume `data` ; pour la sortir : `docker compose cp songsetcentral:/songsetcentral/pb_data/backups .` |
| Mac (Terminal, dans le dossier du serveur) | `"./Start Songvelope.command" backup` | Arrêtez le serveur, puis `"./Start Songvelope.command" restore NOM` | `~/Library/Application Support/SongSetCentral-Zentrale/pb_data` |
| Windows | `"Start Songvelope.bat" backup` | Arrêtez le serveur, puis `Restore backup.bat` | `%LOCALAPPDATA%\SongSetCentral-Zentrale\pb_data` |

Déménagement vers un nouvel ordinateur : [guide à part](umzug.fr.md). Si quelque chose est cassé : [Urgence](notfall.fr.md).

## 6. Mettre à jour

- **Linux :** `sudo songsetcentral update`
- **Docker :** `./zentrale.sh update`
- **Mac, Windows :** téléchargez le nouveau paquet, arrêtez l'ancien serveur, démarrez le nouveau. Les données sont à part et restent.

Si quelque chose se passe mal, `sudo songsetcentral rollback` ou `./zentrale.sh rollback` ramène l'ancienne version avec ses données.
Mac et Windows : restaurez la sauvegarde `before_update_…`, puis démarrez l'ancien paquet.

## 7. Réglages

Linux : `/etc/songsetcentral/songsetcentral.env`, puis `sudo systemctl restart songsetcentral`. Docker : fichier `.env` à côté du fichier
Compose, puis `docker compose up -d`. Mac et Windows : fichier `settings.env` dans le dossier des données.

| Réglage | Signification | Par défaut |
|---|---|---|
| `SSC_URL` | adresse publique pour les liens d'invitation | celle de la configuration |
| `SSC_SMTP_HOST`, `SSC_SMTP_PORT`, `SSC_SMTP_USER`, `SSC_SMTP_PASSWORD`, `SSC_MAIL_FROM` | boîte mail pour l'envoi ; c'est plus simple sous `/operator` → Fonctionnement. Si elle est indiquée ici, seule celle-ci compte | rien |
| `SSC_EMAIL_VERIFICATION` | Vide : les nouveaux comptes confirment leur adresse par un lien dès qu'une boîte mail est configurée ; désactivable sous `/operator` → Règles. `off` : jamais. `required` : également tous les comptes existants | vide |
| `SSC_IMPRINT_URL`, `SSC_PRIVACY_URL`, `SSC_TERMS_URL` | adresses de vos mentions légales, de votre texte sur la confidentialité et de vos conditions d'utilisation, si vous ne les écrivez pas sous `/operator` | rien |
| `SSC_REGISTRATION` | `invite_only` : compte seulement sur invitation. `open` : chacun peut en créer un | `invite_only` |
| `SSC_ORG_STORAGE_LIMIT_MB` | espace par organisation, `off` sans limite | `1024` |
| `SSC_BACKUP_CRON`, `SSC_BACKUP_KEEP` | heure et nombre des sauvegardes, `off` les désactive | `0 3 * * *`, `14` |
| `SSC_TRUSTED_PROXY_HEADER` | en-tête dans lequel votre proxy indique l'adresse des visiteurs | `none` |
| `SSC_BACKUP_DIR`, `SSC_BACKUP_S3_…` et d'autres | deuxième copie, essai, journal : voir [Fonctionnement](betrieb.fr.md#réglages-de-fonctionnement) | rien |
| `SSC_LOG_DAYS` | nombre de jours de conservation des journaux d'accès avec adresses IP | `7` |

Avec Docker, le fichier Compose ne transmet que les réglages qu'il contient. Ajoutez-en d'autres à cet endroit, sous `environment`. Le mot de
passe de messagerie est conservé sans chiffrement dans la base de données et dans les sauvegardes. `SSC_SETTINGS_KEY` (exactement
32 caractères) le chiffre ; **sans cette clé, une sauvegarde ne peut alors plus être restaurée.** Gardez-la à part.

## Proxy inverse ou tunnel

Le serveur n'écoute alors que sur `127.0.0.1:8090` (Linux : `--proxy`, Docker : `SSC_LISTEN=127.0.0.1`). Le proxy doit offrir https, laisser
passer des fichiers jusqu'à 25 Mo et définir lui-même l'adresse des visiteurs.

Exemples prêts à l'emploi avec Docker, chacun dans un dossier : [Caddy](../../install/beispiele/caddy) (le plus simple, https
automatique), [nginx](../../install/beispiele/nginx) (avec votre propre certificat), [Traefik](../../install/beispiele/traefik).
La commande `diagnose` vérifie ensuite si tout est juste. Pour un proxy existant :

```text
# Caddyfile, avec SSC_TRUSTED_PROXY_HEADER=X-Forwarded-For
chor.example.org {
	reverse_proxy 127.0.0.1:8090
}
```

```nginx
# nginx, avec SSC_TRUSTED_PROXY_HEADER=X-Real-IP
location / {
    proxy_pass http://127.0.0.1:8090;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    client_max_body_size 25m;
    proxy_buffering off;          # les modifications arrivent tout de suite
    proxy_read_timeout 360s;
}
```

Cloudflare Tunnel : cible `http://127.0.0.1:8090`, avec `SSC_TRUSTED_PROXY_HEADER=CF-Connecting-IP`. Dans la configuration, saisissez
l'adresse publique `https://…`.

## Si quelque chose ne marche pas

| Problème | Solution |
|---|---|
| D'autres appareils ne joignent pas l'adresse | Même wifi (pas le wifi invité) ? Pare-feu de l'ordinateur : autorisez le port 8090 dans le réseau privé. iPhone : activez **Réglages → Apps → Songvelope → Réseau local**. |
| Le lien d'invitation commence par `127.0.0.1` | L'adresse saisie lors de la configuration était fausse. Linux : `sudo songsetcentral address http://192.168.1.20:8090`. Docker : réglez `SSC_URL`. Mac/Windows : `… address http://…`, puis redémarrez. |
| Code introuvable | Il figure dans le journal à chaque démarrage, tant que le serveur n'est pas configuré. |
| Mot de passe oublié, pas d'envoi d'e-mails | `sudo songsetcentral password-link ADRESSE` ou `./zentrale.sh password-link ADRESSE` affiche un lien avec lequel la personne choisit un nouveau mot de passe. |
| Autre chose ne va pas | `sudo songsetcentral diagnose` ou `./zentrale.sh diagnose` vérifie tout et dit ce qu'il faut faire. |
| Le certificat n'arrive pas | Le domaine pointe-t-il vers l'ordinateur ? Les ports 80 et 443 sont-ils redirigés dans le routeur ? |

## Partitions et droits

Ne partagez que les partitions que vous avez le droit de partager : musique du domaine public, vos propres arrangements ou partitions avec
autorisation. La personne qui exploite le serveur est responsable des contenus et des données personnelles des membres. Lisez les
[conseils aux exploitants](rechtliches.fr.md) avant que d'autres participent.
