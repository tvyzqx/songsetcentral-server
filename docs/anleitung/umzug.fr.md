# Déménager le serveur

[Auf Deutsch](umzug.de.md) · [In English](umzug.en.md) · [En español](umzug.es.md) · [In italiano](umzug.it.md) · [Installation](installation.fr.md) · [Fonctionnement](betrieb.fr.md) · [Urgence](notfall.fr.md)

> Traduction faite par une IA à partir de l'original allemand ; aucun locuteur natif ne l'a relue. En cas de doute, le [texte allemand](umzug.de.md) fait foi.

| Que faut-il déménager ? | Méthode |
|---|---|
| Tout le serveur vers un nouvel ordinateur | [Emporter la sauvegarde](#tout-le-serveur) |
| Seulement une association, une école ou un groupe vers un autre serveur | [Reprendre l'organisation](#une-seule-organisation) |

La façon dont les commandes commencent chez vous se trouve dans le [tableau de Fonctionnement](betrieb.fr.md).

## Tout le serveur

Comptes, mots de passe, groupes, partitions et dates déménagent aussi.

1. **Ancien :** `backup umzug`. Arrêtez ensuite l'ancien serveur pour que personne ne change plus rien.
2. Copiez le fichier `umzug.zip` du dossier `backups` sur le nouvel ordinateur. Il n'est pas chiffré et contient tout.
3. **Nouveau :** [installez](installation.fr.md), mais **ne configurez rien**.
4. **Nouveau :** `restore umzug.zip`, avec le chemin du fichier. Mac et Windows : mettez le fichier dans le dossier `backups`, puis `restore umzug`.
5. Faites pointer l'adresse vers le nouvel ordinateur (domaine ou routeur). Si elle est nouvelle : `address https://nouvelle-adresse`.
6. Lancez `diagnose` et vérifiez dans l'application que tout est là.

Si l'adresse reste la même, les autres ne remarquent rien ; leurs appareils rechargent une fois les données à la prochaine synchronisation. Si
elle est nouvelle, chacun reconnecte son application à la nouvelle adresse avec le même compte.

**Si vous avez configuré une deuxième copie**, les étapes 1 et 2 sont inutiles : saisissez les mêmes réglages `SSC_BACKUP_…` sur le nouvel
ordinateur, reprenez la clé (`backup-key set CLÉ`), regardez avec `backups` et restaurez avec `restore NOM`.

Le dossier `keys` ne déménage pas. Les anciens liens d'invitation ne peuvent donc plus être affichés ; ceux déjà envoyés restent valables.

## Une seule organisation

Les exploitants des deux serveurs le font ensemble. Les deux devraient avoir la même version.

1. **Ancien :** `org-export "Nom de l'organisation"`. Le message indique le fichier. Avec `without-private` à la fin, les notes personnelles et
   les fichiers PDF des membres n'y sont pas.
2. Transmettez le fichier de façon sûre. Il contient toutes les partitions ainsi que les noms et les adresses e-mail des membres, mais aucun mot
   de passe.
3. **Nouveau :** `org-import /chemin/du/fichier.tar`. Cela réussit entièrement ou pas du tout ; ce qui s'y trouve déjà n'est pas touché.
4. Tous les membres connectent leur application au nouveau serveur. Qui n'y avait pas encore de compte choisit son mot de passe avec « Mot de
   passe oublié ? ». Sans envoi d'e-mails, l'exploitant crée le lien : `password-link ADRESSE`.
5. Seulement quand tout est là : fermez l'organisation sur l'ancien serveur.

S'il existe déjà un compte dont l'adresse n'a jamais été confirmée, l'importation s'arrête et l'indique. Si vous savez qu'il s'agit de la même
personne, recommencez avec `link-accounts` à la fin.

Ne sont pas compris : les mots de passe, les invitations, les clés pour les sites web et le journal.

Avec Docker, les fichiers exportés et les sauvegardes sont dans le volume. Pour les sortir :
`docker compose cp songsetcentral:/songsetcentral/pb_data/backups/FICHIER .`
