# Fonctionnement du serveur

[Auf Deutsch](betrieb.de.md) · [In English](betrieb.en.md) · [En español](betrieb.es.md) · [In italiano](betrieb.it.md) · [Installation](installation.fr.md) · [Déménagement](umzug.fr.md) · [Urgence](notfall.fr.md)

> Traduction faite par une IA à partir de l'original allemand ; aucun locuteur natif ne l'a relue. En cas de doute, le [texte allemand](betrieb.de.md) fait foi.

Une fois configuré, le serveur demande peu : de temps en temps un coup d'œil à la page de l'exploitant et une mise à jour.

Dans ce guide, devant chaque commande vient ce qui correspond à votre installation :

| | Ainsi commence chaque commande | Exemple |
|---|---|---|
| Linux | `sudo songsetcentral` | `sudo songsetcentral diagnose` |
| Docker | `./zentrale.sh` (placez le [fichier](../../install/zentrale.sh) à côté du fichier Compose) | `./zentrale.sh diagnose` |
| Mac | `"./Start Songvelope.command"` | `"./Start Songvelope.command" diagnose` |
| Windows | `"Start Songvelope.bat"` | `"Start Songvelope.bat" diagnose` |

## Page de l'exploitant

Ouvrez `https://votre-adresse/operator`. Vous y gérez tout le serveur :

| Section | Ce qu'on peut y faire |
|---|---|
| Aperçu | les chiffres, et ce qui demande votre attention |
| Organisations | créer, renommer, limiter l'espace, changer les rôles, fermer, récupérer, supprimer définitivement |
| Comptes | rechercher, voir qui a quel rôle et où, lien pour un nouveau mot de passe |
| Règles | bibliothèques privées, Chanter ensemble, copie de morceaux, confirmation des nouveaux comptes par e-mail |
| Aspects juridiques | mentions légales, confidentialité et conditions d'utilisation, avec des modèles ([conseils](rechtliches.fr.md)) ; qui a accepté quel texte et quand |
| Signalements | bloquer, débloquer ou supprimer les contenus signalés |
| Fonctionnement | vérification, sauvegardes, espace disque, e-mail, erreurs |

Vous voyez des noms, des adresses e-mail, des rôles et des chiffres, mais ni titres de morceaux, ni paroles, ni partitions, ni dates ; pour un
signalement, seulement le titre signalé. Les bibliothèques privées n'apparaissent que sous forme de nombre. Ce que vous changez dans une
organisation figure dans son journal sous « Exploitant du serveur ».

Cet accès est à part, ce n'est pas votre compte Songvelope. Créez-le une fois :

- Linux : `sudo songsetcentral admin VOTRE@MAIL`
- Docker : `docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert VOTRE@MAIL MOTDEPASSE`

Avec cet accès, on entre aussi dans l'administration de la base de données. Prenez un long mot de passe et ne le communiquez pas.

## Organisations

Une organisation est une association, une école ou simplement un groupe de musique. Un serveur peut en avoir autant que vous voulez ; elles ne
voient rien les unes des autres.

- **Créer :** saisissez le nom et choisissez qui l'administre : quelqu'un qui a un compte sur ce serveur, ou un lien d'invitation. La personne qui
  l'ouvre devient admin. Il ne sert qu'une fois et vaut 7 jours.
- **Les groupes et les personnes** sont gérés par les admins dans l'application, sous « Groupes » → nom de l'organisation.
- **Fermer** retire l'accès à tous les membres. Pendant 30 jours, tout peut être récupéré ; ensuite, le serveur supprime tout définitivement.
  **Supprimer définitivement maintenant** demande le nom de l'organisation. Les comptes sont toujours conservés.
- Une organisation garde toujours au moins un admin.

`SSC_REGISTRATION` détermine si chacun peut créer lui-même un compte et une organisation (voir les réglages).

## Copier des morceaux dans sa propre bibliothèque

Les membres peuvent-ils copier pour eux des morceaux de leurs groupes et les garder en partant ? Trois niveaux décident ; celui du haut
l'emporte :

| Qui | Choix |
|---|---|
| Exploitant, sous « Règles » | les organisations et les groupes décident (par défaut), autorisé partout, autorisé nulle part |
| Organisation, dans l'application sous « Règles » | chaque groupe décide (par défaut), autorisé partout, autorisé nulle part |
| Groupe, dans les réglages du groupe | oui, non, ou selon le type : groupes de musique oui, les autres non. Ici, les responsables le peuvent toujours |

« Nulle part » vaut aussi pour les responsables. L'application respecte ce choix ; les versions plus anciennes ne connaissent que le réglage du
groupe. Techniquement, on ne peut pas empêcher une copie : qui voit un morceau peut aussi l'exporter.

## Bibliothèques privées

Elles permettent à une personne de synchroniser ses propres morceaux entre ses appareils. Les autres ne les voient pas, pas même les admins de ses
organisations. Elles ne sont pas chiffrées : qui administre la base de données peut techniquement regarder dedans.

Sur la page de l'exploitant, vous choisissez qui en a le droit :

| Niveau | Effet |
|---|---|
| Personne (par défaut) | pas de bibliothèques privées |
| Toute personne qui a un compte | chacun peut l'activer pour soi |
| Chaque organisation décide | les admins l'autorisent à leurs membres dans l'application ; au départ, c'est désactivé. Il suffit qu'une organisation l'autorise |

C'est toujours la personne elle-même qui l'active. Vous fixez l'espace par personne ; par défaut, c'est 1 Go.

Si l'autorisation disparaît, la bibliothèque peut encore être lue et synchronisée pendant 30 jours, puis le serveur la supprime. Sur les appareils,
tout reste. Avec **Supprimer maintenant**, vous n'attendez pas ce délai. Les anciennes sauvegardes du serveur contiennent encore les morceaux
jusqu'à ce qu'elles soient supprimées elles-mêmes.

## Chanter ensemble

Les responsables et les personnes qui planifient peuvent partager une setlist pendant 24 heures au plus. Les invités scannent un code QR et lisent
les paroles dans le navigateur, sans application et sans compte. Vous décidez sous `/operator` qui en a le droit : personne (par défaut), toutes
les personnes qui planifient des setlists, ou chaque organisation décide. « Personne » met fin aussitôt aux partages en cours.

**Uniquement dans un cadre privé.** Les paroles sont le plus souvent protégées, et ce réglage ne donne à personne de droits sur elles. Complétez
votre texte sur la confidentialité avant que d'autres utilisent cette fonction. Les invités doivent pouvoir joindre le serveur : s'il n'est
accessible que dans le wifi, ils ont besoin de ce wifi.

## Vérifier ce qui ne va pas

**Vérifier maintenant** sur la page de l'exploitant ou la commande `diagnose` contrôlent l'adresse, https, le proxy, les gros fichiers, le temps
réel, l'e-mail, les droits d'écriture, l'espace et l'heure. Pour chaque point trouvé, il est indiqué ce qu'il faut faire.

![La vérification avec trois remarques et leurs solutions](bilder/pruefung-fr.png)

## Sauvegardes

Chaque nuit à 3 heures, une sauvegarde est faite ; les 14 dernières sont conservées. **Elle se trouve sur le même ordinateur.** Configurez donc une
deuxième copie ailleurs :

**Dossier**, par exemple celui d'un NAS monté ou un disque USB :

```
SSC_BACKUP_DIR=/mnt/nas/songsetcentral
```

Avec Docker, activez en plus la ligne sous `volumes` dans le fichier Compose. Le serveur doit pouvoir écrire dans le dossier.
Linux : `sudo chown songsetcentral: DOSSIER`, et le service a besoin d'une autorisation :
`sudo systemctl edit songsetcentral`, avec `[Service]` et `ReadWritePaths=DOSSIER`.

**Stockage en ligne (S3)**, par exemple chez Hetzner, Backblaze ou sur un second NAS :

```
SSC_BACKUP_S3_ENDPOINT=https://s3.example.org
SSC_BACKUP_S3_BUCKET=mon-bucket
SSC_BACKUP_S3_KEY=…
SSC_BACKUP_S3_SECRET=…
```

Les deux ensemble sont possibles aussi. Si une copie échoue, le serveur réessaie toutes les heures et l'indique sur la page de l'exploitant.

**La clé.** Les copies sont chiffrées. Le serveur crée la clé lors de la première copie. Affichez-la avec `backup-key` et notez-la, de préférence
sur papier ou dans un gestionnaire de mots de passe. **Sans elle, les copies ne valent rien, et elle ne figure pas sur les copies.**

**L'essai.** Chaque dimanche, le serveur restaure la dernière sauvegarde dans un dossier vide, depuis la deuxième copie s'il y en a une, et vérifie
tout. Pour le faire tout de suite : **Essayer la restauration** ou `trial-restore`.

![Les sauvegardes sur la page de l'exploitant](bilder/sicherungen-fr.png)

## Mettre à jour et revenir en arrière

| | Nouvelle version | Retour à la version précédente |
|---|---|---|
| Linux | `sudo songsetcentral update` | `sudo songsetcentral rollback` |
| Docker | `./zentrale.sh update` | `./zentrale.sh rollback` |
| Mac, Windows | téléchargez le nouveau paquet, arrêtez l'ancien serveur, démarrez le nouveau | restaurez la sauvegarde `before_update_…`, puis démarrez l'ancien paquet |

Avant chaque mise à jour, le serveur sauvegarde de lui-même. `rollback` ramène le programme et les données à l'état d'avant la mise à jour. **Ce qui a
été modifié depuis manque alors sur le serveur.** Cela reste dans la sauvegarde `before_rollback_…`, et les modifications pas encore envoyées sont
conservées sur les appareils.

## Comptes

- **Page du compte** pour tous : `https://votre-adresse/account`. Chacun y change son mot de passe, déconnecte tous les appareils et télécharge ses
  données au format ZIP.
- **Mot de passe oublié, mais pas d'envoi d'e-mails :** `password-link ADRESSE` affiche un lien valable 30 minutes. Ne le donnez qu'à cette personne.
- **Configurer une boîte mail :** `/operator` → Fonctionnement → E-mail. Votre fournisseur vous donne le serveur de messagerie, le port, le nom
  d'utilisateur, le mot de passe et l'expéditeur. L'enregistrement n'a lieu que si un e-mail de test part vers vous. La page n'affiche plus jamais le
  mot de passe.
- **Confirmer les nouveaux comptes :** avec une boîte mail, les nouvelles personnes reçoivent un lien par e-mail. Sur la page qui s'ouvre, elles
  lisent vos conditions d'utilisation et les acceptent ; c'est seulement ensuite qu'elles peuvent se connecter. Les comptes existants ne sont pas
  concernés. Si quelqu'un ne reçoit pas d'e-mail, `password-link ADRESSE` aide ; le nouveau mot de passe confirme aussi l'adresse. Les applications
  antérieures à 0.1.17 n'expliquent pas l'attente de l'e-mail. Pour désactiver : `/operator` → Règles.
- **Tester l'e-mail :** `test-mail VOTRE@MAIL` ou le bouton de la page de l'exploitant. Si le serveur de messagerie n'accepte pas un message, le
  serveur réessaie pendant un jour.

## Administrer une organisation

Dans l'application, aussi dans le navigateur, sous « Groupes » → nom de l'organisation : groupes, personnes et leurs rôles, invitations, règles,
espace, journal et fermeture de l'organisation.

Sur la page du compte, les admins voient en plus leur organisation et les responsables leur groupe :

- créer des **invitations** avec une date de fin et un nombre maximal, les voir, les révoquer
- **espace** par groupe
- **journal :** qui a changé des rôles, invité, retiré ou supprimé. Il est effacé après 90 jours
- **accès pour votre site web :** voir ci-dessous

![L'administration avec les invitations et le journal](bilder/verwaltung-fr.png)

## Dates sur votre site web

Un admin active l'accès, et les responsables créent une clé pour les dates, les setlists ou les titres de morceaux. Avec elle, le serveur ne donne
jamais de paroles, de partitions, de notes ni de noms de personnes. Exemple :

```html
<ul id="dates"></ul>
<script>
  fetch("https://votre-adresse/api/ssc/read/events", { headers: { "X-SSC-Key": "ssc_…" } })
    .then((r) => r.json())
    .then(({ items }) => {
      for (const t of items) {
        const li = document.createElement("li");
        li.textContent = new Date(t.starts_at).toLocaleString("fr-FR") + " " + t.title + ", " + t.location;
        document.getElementById("dates").append(li);
      }
    });
</script>
```

La clé se trouve alors dans le code source de votre site. Ce n'est pas grave, car elle ne donne accès qu'à des informations qui pourraient aussi
figurer sur une affiche. Si vous n'en voulez plus, révoquez-la.

## Économiser de l'espace

Les fichiers identiques n'occupent l'espace qu'une fois ; le serveur s'en charge chaque nuit (tout de suite : `dedupe`). Ce qui est supprimé reste
30 jours dans la corbeille.

## Réglages de fonctionnement

L'[installation](installation.fr.md#7-réglages) indique où ils se trouvent.

| Réglage | Signification | Par défaut |
|---|---|---|
| `SSC_BACKUP_DIR` | dossier pour la deuxième copie | rien |
| `SSC_BACKUP_S3_ENDPOINT`, `_BUCKET`, `_KEY`, `_SECRET`, `_REGION`, `_PREFIX` | stockage en ligne pour la deuxième copie | rien |
| `SSC_BACKUP_COPY_KEEP` | nombre de copies conservées par destination | `30` |
| `SSC_BACKUP_ENCRYPT` | `off` désactive le chiffrement des copies | `on` |
| `SSC_BACKUP_KEY` | votre propre clé au lieu de celle créée, au moins 16 caractères | créée automatiquement |
| `SSC_BACKUP_TEST_CRON` | moment de l'essai, `off` le désactive | `41 4 * * 0` |
| `SSC_AUDIT_DAYS` | nombre de jours de conservation du journal, `0` n'en écrit pas | `90` |
| `SSC_LANG` | langue des commandes : `de`, `en`, `es`, `fr` ou `it` | celle du système |
