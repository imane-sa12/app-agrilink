# AgriLink — Frontend Angular (واجهة AgriLink)

Application Angular 22 (composants standalone, signals, Reactive Forms, HttpClient, Router), **entièrement en arabe et RTL**,
connectée au Backend Spring Boot existant (`/api`, port 8085). Polices : Tajawal (texte) et Amiri (titres).

## Prérequis
- Node.js ≥ 20.19 (testé avec 22) et npm
- Le Backend AgriLink démarré sur `http://localhost:8085` (Java 17+, MySQL — voir plus bas)
- Accès Internet côté navigateur pour les polices Google, les tuiles de carte OpenStreetMap et le géocodage Nominatim (inscription)

## Installation et lancement
```bash
npm install
npm start          # http://localhost:4200
```
`npm start` utilise `proxy.conf.json` : tout appel `/api/**` est redirigé vers `http://localhost:8085`.
Cela évite les erreurs CORS (le Backend ne configure **aucun** CORS).

Build de production : `npm run build` → `dist/agrilink-frontend/browser`.

## Configuration
`src/environments/environment.ts` (et `environment.production.ts`) :
| Clé | Rôle |
|---|---|
| `apiUrl` | Base de l'API. `/api` en dev (proxy). En production : URL complète du Backend, ou `/api` derrière un reverse proxy. |
| `features.*` | Interrupteurs des fonctionnalités **sans endpoint Backend** (tous à `false`). Voir `BACKEND_GAPS.md`. |

## Lancer le Backend (rappel, d'après le code fourni)
1. Créer la base MySQL `agrilink_db`.
2. Copier `application-local.example.properties` en `application-local.properties` (identifiants MySQL, `app.jwt.secret` ≥ 32 caractères).
3. `./mvnw spring-boot:run`.
> ⚠️ `spring.jpa.hibernate.ddl-auto=none` : **aucun script SQL n'est fourni dans le ZIP**. Les tables (et les lignes de la table des spécialités) doivent exister, sinon le Backend ne fonctionnera pas.

## Comptes de test
Seul compte réellement créé par le Backend (`AdminInitializer`, valeurs de `application.properties`) :
- Administrateur : `admin@agrilink.com` / `passwordAdmin123`

Les agriculteurs s'inscrivent depuis `/inscription`. Les experts s'inscrivent aussi, puis l'administrateur les valide
(`/admin/experts`) ; ils peuvent alors se connecter.

## Architecture
```
src/app
├─ core/        models (DTO TypeScript), services (1 par module d'API), interceptor JWT, guards de rôle
├─ shared/      composants UI réutilisables (badges, états, modale, pagination, toasts, sélecteur de localisation),
│               pipes (dates arabes, tailles, référence), utilitaires (labels arabes, validations, compression d'images)
├─ layouts/     public-layout (navbar/footer) ; dashboard-layout (barre latérale + en-tête, partagé par les 3 rôles via leur menu)
└─ features/    auth · public · farmer · expert · admin
```
- **Auth** : JWT stocké dans `localStorage`, ajouté par `authInterceptor` ; expiration contrôlée côté client
  (le Backend répond 403 — pas 401 — pour un jeton invalide). Guards `roleGuard` / `guestGuard` ; le Backend reste l'autorité réelle.
- **Erreurs** : `messageErreur()` traduit les erreurs HTTP et les messages Backend connus en arabe (le Backend n'expose pas
  les messages d'erreur dans le corps JSON par défaut → mapping par code HTTP).
- **Photos** : compression côté client (≤ 1600 px, JPEG 80 %), vérification JPEG/PNG/WEBP et 5 Mo (mêmes limites que le Backend),
  envoi `multipart/form-data` (champ `fichier`), affichage via `Blob` (téléchargement protégé par JWT).

## Correspondance des champs de la demande
Le Backend ne stocke que `typeProbleme, culture, description, dateApparition, dateAggravation, localisation, idDemandePrecedente`.
*Stade de croissance, symptômes, conditions de production, informations complémentaires* sont donc ajoutés, avec un libellé arabe,
**à la fin du champ `description`**. Le diagnostic, lui, reste de la seule responsabilité de l'expert (aucun diagnostic automatique).

## Fonctionnalités intégrées (vrais endpoints)
**Public** : accueil (3 derniers contenus), bibliothèque (`/bibliotheque`, recherche, filtres catégorie et type, détail), connexion, inscription agriculteur (4 modes de localisation) et expert.
**Agriculteur** : tableau de bord, création de demande + photos, liste, détail (historique, photos, météo, annulation), **échanges avec l'expert (réponse quand l'expert attend)**, **recommandations** (dans le détail et page « توصياتي »), **consentement au partage anonymisé** (RG16), notifications.
**Expert** : tableau de bord (compteurs réels), profil + spécialités, **demandes affectées avec confirmation / refus** (RG13, RG14), **dossier de diagnostic** (démarrer l'analyse, synthèse, question à l'agriculteur, recommandation avec confirmation, proposition d'un problème résolu), **publications** (brouillon → soumission → publication, modification, retrait), notifications.
**Administrateur** : tableau de bord (compteurs réels), validation des experts, actions sur les comptes (par identifiant), **supervision des demandes + dossier + historiques + affectation manuelle**, **modération des contenus** (publier, refuser, demander une modification, archiver, historique), **catégories** (CRUD), notifications.
**Transverses** : RTL, responsive, états chargement/vide/erreur, confirmations avant actions sensibles, guards par rôle.

## Ce que le backend ne permet pas encore
Voir **`BACKEND_GAPS.md`** : clôture d'une demande, profil/exploitation de l'agriculteur, annuaire des utilisateurs, statistiques, signalements, téléchargement des photos par l'expert/l'admin. Ces écrans restent affichés avec un message explicite (aucune donnée fictive).

## Données à préparer avant de tester
- Spécialités : à insérer en base (aucun script fourni).
- **Catégories** : l'administrateur doit en créer au moins une (`/admin/categories`) avant que les experts puissent publier.

## Tests
Compilation et parcours **non exécutés dans l'environnement de rédaction** (réseau coupé : `npm ci` impossible). Vérification statique de la syntaxe TypeScript uniquement.
À faire chez vous : `npm ci && npm run build`, puis le parcours complet contre le vrai backend (voir le bilan).
