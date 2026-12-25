# Mini-projet CI/CD

Binôme : **Reda Kebdani** et **Fatima Zahra Bouaarfa**

Une application Node.js est testée par GitHub Actions, publiée comme image Docker versionnée dans GHCR, puis déployée à la main sur Amazon EC2 dans la version choisie.

## Machines nécessaires

**Une seule VM** : une instance EC2 Ubuntu Server 24.04 LTS, x86_64, type `t3.micro`. Les exécuteurs (runners) sont fournis par GitHub. Aucune VM locale ni serveur Jenkins n'est nécessaire.

## Contenu

| Chemin | Rôle |
|---|---|
| `src/`, `test/` | Application et tests (aucune dépendance npm) |
| `Dockerfile` | Image, avec le tag et le commit inscrits au build |
| `.github/workflows/ci.yml` | Tests sur `develop` et `main`, publication depuis `main` |
| `.github/workflows/deploy.yml` | Déploiement manuel d'un tag |
| `.github/workflows/setup-ec2.yml` | Installation manuelle de Docker sur l'instance |
| `scripts/ec2-user-data.sh` | Installation de Docker sur l'instance |
| `scripts/deploy.sh` | Remplacement du conteneur, exécuté sur EC2 |
| `scripts/verify.sh` | Contrôle HTTP et contrôle de version |

## Lancer en local

```bash
npm test
docker build -t mini-projet-cicd:dev .
docker run --rm -p 3000:3000 mini-projet-cicd:dev
curl http://localhost:3000/api/health
curl http://localhost:3000/api/version
```

## Mise en place

### 1. Dépôt GitHub

Créer un dépôt vide `mini-projet-cicd`, puis, depuis ce dossier :

```bash
git init -b main
git add .
git commit -m "Première version"
git remote add origin https://github.com/Redak9000/mini-projet-cicd.git
git push -u origin main
git push origin main:develop
```

### 2. Instance EC2

1. Lancer une instance Ubuntu Server 24.04 LTS (x86_64), `t3.micro`, avec une paire de clés réservée au projet.
2. Groupe de sécurité : TCP 80 (HTTP) et TCP 22 (SSH). Les runners GitHub n'ont pas d'adresse fixe : SSH doit donc rester joignable, avec authentification par clé uniquement.
3. Coller `scripts/ec2-user-data.sh` dans **User data**. En cas d'oubli, lancer **Actions > Préparer la VM EC2** après avoir créé les secrets.
4. Associer une Elastic IP, pour garder la même adresse après un redémarrage.

Arrêter ou supprimer l'instance et libérer l'Elastic IP après la soutenance pour éviter des frais.

### 3. Secrets GitHub

Dans **Settings > Environments**, créer `production`, puis y ajouter :

| Secret | Valeur |
|---|---|
| `EC2_HOST` | Adresse IP publique de l'instance |
| `EC2_USER` | `ubuntu` |
| `EC2_SSH_KEY` | Contenu complet du fichier `.pem` |
| `EC2_KNOWN_HOSTS` | Résultat de `ssh-keyscan -t ed25519 ADRESSE_IP` |

Comparer l'empreinte obtenue avec celle affichée dans le journal système de l'instance (console EC2). Le jeton GHCR est le `GITHUB_TOKEN` temporaire : aucun secret à créer pour lui.

## Déployer ou restaurer une version

1. Relever le tag (`sha-` + 12 caractères) dans le résumé de l'exécution CI.
2. **Actions > Déploiement EC2 > Run workflow**, branche `main`, saisir le tag.
3. Pour restaurer une ancienne version, refaire la même chose avec son tag.

## Refaire la démonstration

| Étape | Action | Résultat attendu |
|---|---|---|
| 1 | Push sur `main` | Tests réussis, image **v1** publiée |
| 2 | Déployer le tag v1 | HTTP 200, `/api/version` donne v1 |
| 3 | Dans `src/app.js`, remplacer `status: 'ok'` par `status: 'ko'`, push sur `main` | Tests en échec, publication **sautée** |
| 4 | Rétablir `ok`, modifier le titre de la page, push sur `main` | Image **v2** publiée |
| 5 | Ouvrir `/api/version` sans rien déployer | Toujours v1 |
| 6 | Déployer le tag v2 | HTTP 200, v2 en service |
| 7 | Déployer de nouveau le tag v1 | HTTP 200, v1 en service |
