# Instructions Codex — Gallo Giro Employee & Payroll Archive

## Mission

Mettre en ligne une démonstration fonctionnelle, en anglais, pour Miguel et Chris (Gallo Giro Corp). Partir du code de ce ZIP, pas d’un nouveau mockup. Conserver le design actuel, le menu, les couleurs et les fiches individuelles. Le projet est un site statique sans dépendance ; ne pas le réécrire en React ou Astro à ce stade. Si une intégration dans un projet Astro existant est nécessaire, préserver l’interface et les comportements, et valider à nouveau les tests.

## 1. Installation et démarrage

1. Décompresser le ZIP dans un nouveau dossier `gallo-giro-payroll-demo`.
2. Vérifier Node.js >= 18, puis lancer `npm run check` et `npm run dev`.
3. Ouvrir `http://localhost:4173` ; inspecter le résultat sur desktop et mobile. Le code est dans `public/`.

## 2. Contrôles fonctionnels

- Overview : vérifier les quatre indicateurs, le graphique des coûts par restaurant et le statut NCR simulé.
- Employees : ouvrir plusieurs fiches individuelles et vérifier les heures, les taux horaires, les montants, les deux périodes et le statut actif/ancien salarié.
- Timekeeping et Review queue : vérifier les filtres par période, restaurant et recherche par nom ou identifiant ; vérifier les cas sans résultat.
- Export CSV : vérifier que les lignes exportées correspondent au périmètre filtré et que le fichier s’ouvre dans Excel.
- Archive status : simuler une livraison finale, puis couper NCR ; retourner dans Employees et vérifier que les fiches et les données historiques sont toujours consultables. Vérifier que la simulation ne prétend pas effectuer de connexion réelle.
- Vérifier l’absence d’erreur JavaScript, l’affichage à 1440 px et 390 px, les débordements horizontaux et la fermeture de la fiche par le bouton et par Échap.

## 3. Déploiement de la démo

Créer un dépôt GitHub dédié, de préférence privé, dans le compte O7 Digital. Ne pas modifier les dépôts existants. Ne publier que les fichiers du ZIP. Ne pas inclure les documents NCR, des données client réelles, des secrets ou des clés API.

Sur Vercel, créer un nouveau projet (ex. `gallo-giro-payroll-demo`), importer le dépôt, choisir Framework Preset **Other**, laisser les commandes d’installation et de build vides, et utiliser `public` comme Output Directory. Le fichier `vercel.json` décrit cette configuration. Une autre option est de servir directement `public/` sur le serveur web de démonstration. Ne pas acheter de serveur ou de licence pour cette démo.

Après autorisation de publier, déployer et fournir l’URL réelle accessible à Miguel et Chris, le lien du dépôt et le résultat des tests. Vérifier l’URL depuis un navigateur sans session d’administration. Si une protection d’accès est nécessaire, la configurer avec le client avant de partager le lien. Ne pas annoncer un déploiement réussi tant que le site n’a pas été vérifié.

## 4. Architecture cible (ne pas implémenter ni connecter dans cette démo)

Conserver Microsoft SQL Server comme moteur de données pérenne, sous le contrôle de Gallo Giro, même si le contrat MenuLink prend fin. L’application peut être hébergée sur Windows ou Linux sans changer de moteur de base. Le serveur définitif, son stockage, les sauvegardes et la licence SQL doivent être dimensionnés après confirmation du volume réel et de l’historique disponible par NCR.

La future API serveur devra utiliser des identifiants protégés et un accès limité en lecture aux données nécessaires ; aucun accès direct à SQL depuis le navigateur. Prévoir une authentification, des rôles RH/administration, un journal d’accès et des exports autorisés. Préserver l’historique hors des tables soumises aux fenêtres de réplication, et vérifier les volumes, dates, doublons et rapprochements avant tout arrêt de NCR.

Le mapping devra être confirmé sur les tables réellement reçues. Points de départ : `ST_Employees` (fiches), `ST_EmployeePayrollDay` (montants et heures par date et type de paie), `ST_EmployeePunches` (pointages), `ST_EmpJobRates` (taux), `ST_Jobs` et `ST_Sites` (référentiels). La démo ne constitue pas un calculateur de salaire, un bulletin officiel, un outil de versement ou une preuve de disponibilité de l’historique complet. Ne pas afficher ni répliquer de données personnelles non nécessaires.

## Livrables attendus

- Code versionné et projet de démonstration isolé.
- URL de preview vérifiée si le déploiement est autorisé.
- Résultats des tests et liste des éventuelles limites.
- Instructions de relance et de déploiement mises à jour.
