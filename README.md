# Gallo Giro | Employee & Payroll Archive — Demo

Prototype interactif en anglais, repris du dernier mockup O7 Digital Consulting. Le but est de présenter à Miguel et Chris la consultation indépendante de l’historique MenuLink, même après l’arrêt de la réplication NCR.

## Démarrage local (Node.js 18+)

```bash
npm run check
npm run dev
```

Ouvrir http://localhost:4173. Aucune dépendance npm à installer. On peut également ouvrir directement `public/index.html` dans un navigateur.

Sur macOS, ouvrir la démo avec Firefox :

```bash
open -a Firefox http://localhost:4173
```

## Dépôt et projet retenus

Le ZIP fourni est installé à la racine du dépôt existant [o7digital/egg-mlk-backp](https://github.com/o7digital/egg-mlk-backp), dans `/Users/oliviersteineur/EGG-MlK-HR`. La branche de livraison est `codex/gallo-giro-payroll-demo`.

La démo publique vérifiée est disponible sur **https://gallo-giro-payroll-demo.vercel.app**.

Le projet Vercel dédié est `gallo-giro-payroll-demo`, dans l'équipe `olivier-steineur`, et est connecté au dépôt GitHub ci-dessus. L'interface, les données fictives et les comportements du ZIP sont conservés. Les consignes d'origine sont archivées dans `CODEX_INSTRUCTIONS.md` ; le choix de dépôt effectué dans cette conversation prévaut sur la proposition d'en créer un autre.

## Déploiement statique

Le dossier `public/` est autonome. Il peut être servi par Nginx, Apache, ou un hébergement de sites statiques. Sur Vercel, le preset est **Other**, le dossier de sortie est `public`, et les commandes d'installation et de build sont vides, conformément à `vercel.json`. Aucun bundle ni dépendance applicative n'est nécessaire.

Pour relier une nouvelle copie locale au projet existant et redéployer avec la CLI Vercel authentifiée :

```bash
vercel link --yes --project gallo-giro-payroll-demo --scope olivier-steineur
vercel project inspect --scope olivier-steineur --non-interactive
npm run check
vercel pull --yes --environment=production --scope olivier-steineur
vercel build --prod --scope olivier-steineur
vercel deploy --prebuilt --prod --scope olivier-steineur
```

Vérifier ensuite les cinq écrans, les fiches et l'export depuis l'URL publique dans une session Firefox sans connexion Vercel. Les fichiers `.vercel/` et `.env*` sont ignorés par Git. Les résultats de vérification sont consignés dans `TEST_RESULTS.md`.

## Contenu

- `public/index.html` : structure des écrans et navigation.
- `public/assets/styles.css` : design responsive, identique au mockup de référence.
- `public/assets/demo-data.js` : huit employés fictifs, trois sites, deux périodes de paie.
- `public/assets/app.js` : filtres, fiches individuelles, indicateurs, export CSV et simulation NCR.
- `public/brand/el-gallo-giro-logo.png` : logo El Gallo Giro repris à l'identique du dashboard [o7digital/egg-planner](https://github.com/o7digital/egg-planner/blob/2977440/public/brand/el-gallo-giro-logo.png), affiché dans le menu sur ordinateur et mobile.
- `scripts/serve.mjs` : petit serveur HTTP local de développement.
- `CODEX_INSTRUCTIONS.md` : consignes de mise en place, de tests et de déploiement.

## Périmètre

Démo front-end uniquement. Les montants, noms, sites, événements et statuts sont fictifs. Il n’y a ni authentification réelle, ni API, ni accès SQL Server, ni réplication, ni sauvegarde réelle. Les calculs de démonstration ne sont pas un moteur de paie. L’export fourni est CSV (ouvrable dans Excel), pas un fichier XLSX natif. Le statut de déconnexion est une simulation en mémoire et se réinitialise au rechargement de la page.

La production sera un projet séparé : SQL Server pérenne sous le contrôle de Gallo Giro, archive historique protégée, API sécurisée et accès RH autorisés. Aucune donnée réelle ni document NCR confidentiel ne doit être ajouté au dépôt de démonstration.
