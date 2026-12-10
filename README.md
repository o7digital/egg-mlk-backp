# Gallo Giro | Employee & Payroll Archive — Private demo

Démo en anglais issue du ZIP fourni, avec le logo repris de [egg-planner](https://github.com/o7digital/egg-planner/blob/2977440/public/brand/el-gallo-giro-logo.png). L'interface et les parcours de paie sont conservés ; l'accès utilise maintenant une authentification réelle côté serveur.

Démo : **https://gallo-giro-payroll-demo.vercel.app**. Dépôt : [o7digital/egg-mlk-backp](https://github.com/o7digital/egg-mlk-backp), branche `codex/gallo-giro-payroll-demo`. Projet Vercel : `olivier-steineur/gallo-giro-payroll-demo`.

## Accès

Trois comptes nominatifs ont été provisionnés : Miguel et Chris en consultation, Olivier en super administrateur. Les identités de provisionnement restent dans `.local/accounts.json`, hors Git. Les mots de passe temporaires sont aléatoires, valables sept jours et doivent être remplacés avant tout accès aux fiches ou aux exports. Ils sont remis dans un fichier privé sur l'ordinateur d'Olivier, jamais dans le dépôt.

Le super administrateur dispose du menu **System setup**, du plan Windows / SQL Server et de la liste des comptes. Il peut réinitialiser le mot de passe d'un autre utilisateur ; les sessions de celui-ci sont alors révoquées immédiatement. Le nouveau mot de passe n'est affiché qu'une fois. Le changement de son propre mot de passe se fait par **Change password**.

Pas d'inscription publique ni d'envoi automatique d'email. En cas de perte du mot de passe du super administrateur, une intervention de l'exploitant sur le stockage d'authentification sera nécessaire ; aucun accès de secours public n'est fourni.

## Sécurité et données

Better Auth gère le hachage des mots de passe, les sessions et les cookies HttpOnly / SameSite=Lax, Secure sur HTTPS. Une session dure au maximum huit heures. La limitation des connexions est stockée en base (dix tentatives par minute et par adresse client). Les POST exigent l'origine publique exacte et un corps JSON.

Le HTML du dashboard et les fixtures sont hors de `public/`. Les données et les exports passent par des endpoints vérifiant la session et le changement de mot de passe. Les opérations d'administration vérifient également le rôle côté serveur. Les réponses portent `private, no-store`, une politique CSP et une protection contre l'intégration en iframe.

Une base Neon Postgres dédiée, `gallo-giro-demo-auth`, conserve uniquement l'identité, les sessions, les compteurs et les événements d'accès de la démo. Son plan Marketplace est gratuit. Aucun accès au serveur Windows ou à SQL Server n'est effectué. Les montants et les employés sont fictifs ; la simulation NCR reste en mémoire dans le navigateur. Ceci n'est pas un moteur de paie ou un outil de versement.

## Démarrage local

Node.js 24 LTS recommandé. Installer les dépendances et fournir les variables privées :

```bash
npm ci
vercel link --yes --project gallo-giro-payroll-demo --scope olivier-steineur
vercel env pull .env.local --yes --environment development --scope olivier-steineur
```

Le serveur doit disposer de `DEMO_AUTH_DATABASE_URL` et d'un `BETTER_AUTH_SECRET` d'au moins 32 caractères. `.env.example` décrit les clés. Le script `npm run accounts:setup` peut initialiser le schéma et les comptes depuis un fichier privé `.local/accounts.json` contenant des objets `email`, `name`, `role` (`viewer` ou `super_admin`). Il génère un secret local manquant et préserve les comptes existants ; aucun provisionnement n'a lieu au démarrage HTTP. Les nouveaux identifiants sont enregistrés dans `Downloads/Gallo_Giro_Demo_Acces_Temporaires.txt`, avec des droits de fichier limités au propriétaire.

```bash
npm run check
npm test
npm run dev
open -a Firefox http://localhost:4173
```

Le serveur charge `.env.local`. `AUTH_BASE_URL` peut remplacer l'origine locale ; la production utilise l'URL publique ci-dessus. Un secret ou une base manquante bloque l'accès aux pages protégées. Ouvrir directement le HTML avec une URL `file:` ne permet plus d'utiliser la démo.

Les secrets Production sont gérés dans Vercel. Un `vercel env pull` peut remplacer `.env.local` et ne restitue pas les secrets sensibles Production : ne pas écraser un secret local sans l'avoir conservé séparément.

## Vérifications

`npm test` lance les tests d'intégration HTTP contre le stockage d'authentification configuré et crée uniquement des comptes de vérification temporaires, supprimés à la fin. Pour les tests Firefox, installer son moteur Playwright si nécessaire, puis :

```bash
node scripts/browser-fixture.mjs
npm run test:browser
node scripts/browser-fixture.mjs --cleanup
```

Les tests de navigateur utilisent les trois identifiants privés pour vérifier le premier accès, sans modifier leurs mots de passe. Ils exercent le changement de mot de passe et la réinitialisation sur deux comptes de vérification distincts. Les fichiers de session restent dans `.local/` ; ne pas les publier. Le paramètre `DEMO_URL` permet de vérifier une URL déployée. Voir `TEST_RESULTS.md`.

## Déploiement

Cette version possède une fonction serveur ; elle ne doit plus être publiée comme un simple dossier statique. `vercel.json` utilise `npm ci`, `npm run check`, les assets publics et `api/index.js`, avec des réécritures pour les routes protégées.

```bash
npm run check
npm test
vercel project inspect --scope olivier-steineur --non-interactive
vercel pull --yes --environment=production --scope olivier-steineur
vercel build --prod --scope olivier-steineur
vercel deploy --prebuilt --prod --scope olivier-steineur
```

Configurer `BETTER_AUTH_SECRET` en secret Production avant le premier déploiement, et connecter le stockage d'authentification au projet. Les previews sans configuration échouent sans donner accès aux données. Vérifier l'URL publique dans Firefox sans session Vercel, puis les trois rôles et les exports.

## Windows Server et SQL Server

[WINDOWS_SERVER_PLAN.md](WINDOWS_SERVER_PLAN.md) décrit l'architecture cible, les paramètres à confirmer avec Chris et les étapes de mise en place. Les champs **System setup** sont des repères de préparation, désactivés dans cette démo. Le serveur Node est portable ; le déploiement Windows, l'adaptateur SQL Server et la validation des données restent à implémenter.

`CODEX_INSTRUCTIONS.md` conserve les consignes initiales du ZIP. Les demandes ultérieures d'authentification et de préparation Windows expliquent l'ajout du serveur et remplacent la contrainte initiale de publication purement statique.
