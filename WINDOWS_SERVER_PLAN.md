# Windows Server / Microsoft SQL Server — plan d'installation

Ce document prépare l'installation définitive avec Chris. La démo actuelle ne se connecte ni au serveur Windows, ni à SQL Server, ni à NCR. L'écran **System setup**, réservé au super administrateur, présente les paramètres et les validations à prévoir ; ses champs de connexion sont désactivés.

## Architecture visée

Navigateur HTTPS → IIS / reverse proxy → service Node.js → API avec contrôle de session et de rôle → archive Microsoft SQL Server.

Le navigateur ne reçoit jamais un identifiant SQL et n'ouvre jamais de connexion directe à SQL Server. Le compte de lecture de l'archive doit uniquement pouvoir lire les tables approuvées. Les écritures liées aux utilisateurs, sessions et journaux d'accès devront utiliser une base ou un schéma distinct avec des droits adaptés.

Pour cette démo, Better Auth conserve les comptes, mots de passe hachés, sessions, compteurs de tentatives et événements d'accès dans une petite base Neon Postgres dédiée, sur le plan gratuit. Les fiches de paie demeurent des fixtures côté serveur. Ce stockage d'authentification n'est pas la future archive de paie.

## Informations à confirmer avec Chris

| Paramètre | Décision attendue |
| --- | --- |
| Windows Server | Version, hôte, stockage, mises à jour et exploitation |
| Domaine HTTPS | Nom, certificat valide et renouvellement |
| Instance SQL Server | Hôte, instance, édition/version et port TCP configuré |
| Base d'archive | Nom, propriétaire Gallo Giro et conservation historique |
| Authentification SQL | Identité du service Windows ou compte SQL dédié, selon l'infrastructure |
| Chiffrement SQL | TLS activé et certificat de serveur validé ; aucune désactivation de validation en production |
| Pare-feu | SQL accessible uniquement depuis l'API autorisée, pas depuis Internet |
| Sauvegardes | Rétention, copie externe, procédure et test de restauration |
| Accès applicatifs | Rôles, comptes autorisés, gestion des départs et politique de mots de passe |
| Historique NCR | Périodes disponibles, volumes, doublons, rapprochements et livraison finale |

## Mise en place prévue

1. Préparer le serveur, le domaine HTTPS, les sauvegardes et le compte de service ; garder le port Node sur l'interface locale derrière le reverse proxy.
2. Installer une version Node.js 24 LTS maintenue et déployer un commit approuvé. Exécuter `npm ci`, `npm run check` et les vérifications dans un environnement de préproduction.
3. Configurer les secrets du service sans les ajouter au dépôt ni les transmettre au navigateur. Le serveur actuel utilise `AUTH_BASE_URL`, `BETTER_AUTH_SECRET` et `DEMO_AUTH_DATABASE_URL` ; `HOST=127.0.0.1` et `PORT=4173` restent configurables.
4. Configurer l'origine publique exacte, les cookies HTTPS, le proxy et une extraction fiable de l'adresse client pour la limitation des tentatives. Ne pas exposer directement Node en parallèle du proxy.
5. Implémenter et tester l'adaptateur SQL Server pour les données métier. Confirmer le mapping de `ST_Employees`, `ST_EmployeePayrollDay`, `ST_EmployeePunches`, `ST_EmpJobRates`, `ST_Jobs` et `ST_Sites` sur les tables réellement reçues.
6. Choisir la destination de l'authentification définitive. Better Auth documente un [adaptateur Microsoft SQL Server](https://better-auth.com/docs/adapters/mssql), mais cette démo utilise Postgres : l'adaptateur, les migrations et les requêtes d'administration devront être adaptés et testés avant de remplacer ce stockage. Changer simplement une URL ne suffit pas.
7. Installer le processus Node comme service supervisé, avec démarrage automatique, redémarrage contrôlé, journaux protégés et compte non administrateur. Configurer le reverse proxy IIS et le certificat.
8. Vérifier les connexions, les rôles, les exports, les sauvegardes/restaurations et la consultation de l'historique après coupure de la réplication NCR avant toute bascule.

## Séparation déjà présente dans le code

- `server/auth.mjs` : identité et sessions.
- `server/app.mjs` : autorisations, pages protégées et exports.
- `server/fixtures.mjs` : données de démonstration à remplacer par l'accès SQL validé.
- `server/views/dashboard.html` et `public/assets/` : interface conservée, indépendante du moteur de données.
- `scripts/serve.mjs` : entrée HTTP Node portable ; `api/index.js` adapte le même serveur au déploiement Vercel actuel.

Le dimensionnement, les licences SQL Server, le service Windows, le reverse proxy et la connexion réelle restent à réaliser après validation de l'infrastructure. Aucun test de connexion ni migration SQL Server n'est simulé comme réussi.
