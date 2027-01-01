# Urgence

[Auf Deutsch](notfall.de.md) · [In English](notfall.en.md) · [En español](notfall.es.md) · [In italiano](notfall.it.md) · [Installation](installation.fr.md) · [Fonctionnement](betrieb.fr.md) · [Déménagement](umzug.fr.md)

> Traduction faite par une IA à partir de l'original allemand ; aucun locuteur natif ne l'a relue. En cas de doute, le [texte allemand](notfall.de.md) fait foi.

**Gardez votre calme : chaque appareil a sa propre copie des partitions et continue de fonctionner sans le serveur.** Vous pouvez répéter et
jouer pendant que vous réglez le problème. Ne désinstallez pas les applications.

La façon dont les commandes commencent chez vous se trouve dans le [tableau de Fonctionnement](betrieb.fr.md).

| Que se passe-t-il ? | Que faire |
|---|---|
| Personne ne joint le serveur | 1. `diagnose`. 2. `logs` affiche les derniers messages. 3. Redémarrez : `sudo systemctl restart songsetcentral` ou `docker compose restart` |
| Quelque chose ne marche plus après une mise à jour | `rollback` |
| Quelque chose d'important a été supprimé | Regardez d'abord dans la corbeille de l'application : la restauration est possible pendant 30 jours |
| Ce n'est pas dans la corbeille | [Restaurer une sauvegarde](#restaurer-une-sauvegarde) |
| L'ordinateur est en panne ou a disparu | [Recommencer avec la copie](#lordinateur-a-disparu) |
| « Fichier de la base de données endommagé » ou des partitions ne s'ouvrent pas | [Vérifier les données](#vérifier-les-données) |
| Le disque est plein | [Faire de la place](#le-disque-est-plein) |
| Une personne étrangère connaît un mot de passe | [Protéger le compte](#un-mot-de-passe-est-connu) |

## Restaurer une sauvegarde

1. `backups` affiche toutes les sauvegardes, y compris celles de la deuxième copie.
2. `backup avant` garde l'état actuel, même s'il est abîmé.
3. `restore NOM`. Le serveur redémarre ensuite.

Tout ce qui a été modifié après la sauvegarde manque alors sur le serveur. Les appareils rechargent l'état du serveur ; les modifications qu'un
appareil n'avait pas encore envoyées ne sont pas perdues.

## L'ordinateur a disparu

Il vous faut la deuxième copie et sa [clé](betrieb.fr.md#sauvegardes).

1. [Installez](installation.fr.md) sur un nouvel ordinateur, sans configurer.
2. Saisissez les réglages `SSC_BACKUP_DIR` ou `SSC_BACKUP_S3_…` comme avant et redémarrez.
3. `backup-key set CLÉ`
4. `backups` affiche les copies, `restore NOM` récupère la plus récente.
5. Faites pointer l'adresse vers le nouvel ordinateur, puis `diagnose`.

Si vous n'avez que le fichier `….zip.ssc` : mettez-le dans un dossier, indiquez celui-ci comme `SSC_BACKUP_DIR` et continuez à l'étape 3.

**Pas de sauvegarde ?** Alors les partitions sont encore sur les appareils. Configurez un nouveau serveur, et la personne qui a le plus de
morceaux les partage de nouveau avec un groupe. D'ici là, ne retirez rien de l'application.

## Vérifier les données

`check` regarde si la base de données est intacte, si les références sont justes et si chaque fichier est encore exactement tel qu'il a été
envoyé. Il ne change rien.

`check repair` fait d'abord une sauvegarde, puis corrige ce qui peut l'être sans perte : fichiers qui n'appartiennent à rien, références qui ne
mènent nulle part et fichiers endommagés dont il existe un second exemplaire intact. Ce qui reste figure dans le message : envoyez de nouveau ces
partitions ou restaurez une sauvegarde. Des fichiers endommagés sont le signe d'un disque en fin de vie.

## Le disque est plein

Tant que plus rien ne tient, le serveur n'accepte aucune modification ; la lecture continue de marcher et rien ne s'abîme. Les appareils gardent
leurs modifications et les envoient plus tard.

1. Supprimez les anciennes sauvegardes inutiles (dossier `backups`), mais jamais la seule.
2. Videz la corbeille dans l'application.
3. Réduisez `SSC_BACKUP_KEEP` ou prenez un disque plus grand.

## Un mot de passe est connu

- **Celui d'un membre :** changez le mot de passe sur `/account`. Cela déconnecte tous les autres appareils.
- **Celui d'un admin :** pareil, puis regardez dans « Journal » ce qui a été changé et révoquez les invitations étrangères.
- **L'accès de l'exploitant :** définissez un nouveau mot de passe comme lors de sa [création](betrieb.fr.md#page-de-lexploitant). Vérifiez sous
  `/_/` s'il y a des accès étrangers.
- **La clé des sauvegardes :** renommez le fichier `backup.key` dans le dossier `keys` et redémarrez. La prochaine copie reçoit une nouvelle clé.
  Les anciennes copies ont toujours besoin de l'ancienne ; supprimez-les dès qu'il y en a assez de nouvelles.

Si des données de membres sont tombées entre des mains étrangères, vous devez peut-être le signaler dans les 72 heures à l'autorité de protection
des données.

## Comment les copies sont chiffrées

Pour les spécialistes, au cas où ce programme n'existerait plus un jour. Le fichier commence par la ligne
`SSCBACKUP1 <sel> <taille des blocs>`. Chaque ligne suivante est un bloc en Base64 : 12 octets de nonce, contenu, 16 octets de contrôle,
AES-256-GCM. La clé d'un bloc est HMAC-SHA256 avec la clé des sauvegardes (majuscules et chiffres, sans tirets) sur le texte
`SSCBACKUP1:<sel>:<numéro à partir de 0>:<more ou last>`, le bit le plus haut de chacun des 32 octets étant effacé. Mis bout à bout, les blocs
donnent un fichier ZIP normal avec `data.db` (SQLite) et le dossier `storage`.
