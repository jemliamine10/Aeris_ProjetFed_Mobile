# AERIS Mobile

Application mobile **iOS & Android** d’AERIS (Expo SDK 58 · React Native 0.88 · TypeScript · Expo Router), avec deux espaces :
**médecin** et **patient**. Elle reprend l’identité du site web : palette teal / nuit, polices Questrial, Urbanist et IBM Plex Mono,
halo animé et marque à orbites.

> L’application mobile **n’a aucune fonction d’IA**. Elle ne montre ni analyse, ni score de modèle, ni Grad-CAM, ni assistant.
> La seule « priorité » affichée est la règle SpO₂ documentée du site (≤ 90 % élevée, ≤ 94 % modérée).

## Dépôts du projet

| | |
|---|---|
| Mobile (ce dépôt) | https://github.com/jemliamine10/Aeris_ProjetFed_Mobile |
| Backend Spring | https://github.com/ChedyKorbi/Aeris_ProjetFed_Backend (branche `feat/cxr-integration`) |
| Frontend web | https://github.com/ChedyKorbi/Aeris_ProjetFed_Frontend (branche `feat/cxr-integration`) |
| Vision (radio thoracique) | https://github.com/jemliamine10/Aeris_ProjetFed_AI_Vision |

## Démarrer

```bash
cd mobile
npm install
cp .env.example .env          # puis renseignez EXPO_PUBLIC_API_URL
npx expo start                # QR code → Expo Go / build de dev ; touche w → aperçu web
```

- **Sur un téléphone :** `EXPO_PUBLIC_API_URL` doit pointer vers l’adresse IP de votre PC sur le réseau local
  (ex. `http://192.168.1.20:8088`), pas vers `localhost`.
- **Face ID** ne fonctionne pas dans Expo Go : il faut un build de développement
  (`npx expo run:ios` / `run:android`, ou `npx eas-cli build --profile development`).
- **Aperçu web :** l’application s’affiche **dans un cadre de téléphone**, comme un simulateur. Ce n’est qu’un aperçu :
  sur le web, les jetons restent dans `sessionStorage`, alors que sur iOS et Android ils vont dans le Keychain / Keystore.

## Backend : le Spring existant, sans modification

L’application appelle directement l’API Spring (`/api/v1/...`) avec les mêmes routes, les mêmes rôles et les mêmes règles.

- **Connexion :** `POST /auth/login` renvoie `accessToken`, `refreshToken`, `expiresIn` (15 min) et `user`.
- **Requêtes :** chaque appel envoie `Authorization: Bearer <accessToken>`. Spring est configuré « Bearer token only » ;
  le web passe par un BFF qui stocke les jetons en cookies HttpOnly, le mobile les envoie directement.
- **Renouvellement :** sur un 401, l’application fait **une seule** rotation `POST /auth/refresh`, partagée par toutes les
  requêtes en cours. C’est nécessaire car l’API révoque toutes les sessions si un refresh token est présenté deux fois.
- **Stockage :** le refresh token est dans `expo-secure-store` (Keychain / Keystore) ; l’access token reste en mémoire.
- **Verrouillage biométrique :** optionnel (Face ID / empreinte), activable dans Profil.
- **Rôles :** seuls `DOCTOR` et `PATIENT` peuvent se connecter ; les autres rôles sont renvoyés vers le site web.

### Tester sans MySQL

`dev/mock-api.mjs` est une API de démonstration qui reprend **le même contrat** que Spring (mêmes chemins, mêmes formes JSON),
avec des données synthétiques en mémoire. Elle sert **uniquement au développement**.

```bash
npm run mock-api              # http://127.0.0.1:8088/api/v1
```

| Compte (local, fictif) | Mot de passe |
|---|---|
| `docteur@aeris.local` | `AerisMobile2026!` |
| `patient@aeris.local` | `AerisMobile2026!` |

Avec le vrai backend, utilisez les comptes de démo décrits dans `Aeris_ProjetFed_Backend/docs/SEEDING.md`.

## Écrans

**Avant connexion**
- **Landing premium** : hero animé (orbe « respirante », particules, parallaxe), plateforme, « Deux regards »
  (cliniciens / patients), « Bâti sur la confiance », appel à l’action.
- **Connexion** : formulaire sur verre dépoli, retour haptique.
- **Écran de verrouillage biométrique.**

**Espace médecin** (onglets)

| Écran | Ce qu’il fait | API |
|---|---|---|
| Triage | Indicateurs, liste de travail, renouvellements à décider, file des consultations filtrable | `worklist`, `encounters?status=`, `refills`, `notifications` |
| Consultation | Statut (transitions + version, 409 géré), constantes, contexte, notes, diagnostics (partage), ordonnances (signer / envoyer / PDF / annuler), photos jointes, compte rendu au patient, historique | `encounters/{id}` + sous-routes |
| Agenda | Demandes (confirmer / refuser), rendez-vous à venir (terminer), créneaux sur 14 jours (ouvrir / bloquer) | `appointments`, `availability/day`, `slots/{id}/state` |
| Messages | Conversations, nouvelle conversation, fil avec réponse, clôturer / rouvrir | `threads` |
| Patients | Recherche, fiche (contexte, consultations, fiche PDF, appel), nouvelle consultation | `patients`, `patients/{id}`, `encounters` |
| Profil | Informations, modification, notifications, biométrie, déconnexion | `account/me` |

**Espace patient** (onglets)

| Écran | Ce qu’il fait | API |
|---|---|---|
| Accueil | Prochain rendez-vous, actions rapides, équipe soignante, fil de santé | `appointments`, `care-team`, `timeline` |
| Rendez-vous | À venir / historique, annuler, accepter ou refuser un nouvel horaire ; réservation : annuaire, fiche médecin, créneaux, motif | `appointments`, `doctors/me/directory`, `doctors/{id}/details` |
| Messages | Comme le médecin, côté patient | `threads` |
| Dossier | Comptes rendus (signes d’alerte, PDF), ordonnances (PDF, renouvellement), diagnostics | `records`, `refills`, PDFs |
| Profil | Informations, modification, synthèse santé PDF, biométrie | `account/me`, `health-summary.pdf` |

## Structure

```
src/
  app/                 routes Expo Router (welcome, login, lock, doctor/*, patient/*)
  components/          kit UI (ui.tsx), marque & halo (brand.tsx), tab bar en verre, sheet, cadre téléphone, écrans partagés
  lib/                 api.ts (client Bearer + refresh unique), session.tsx, storage.ts, hooks.ts, documents.ts (PDF), format.ts, types.ts
  theme/tokens.ts      couleurs, polices, rayons, ombres (repris du web)
dev/mock-api.mjs       API de démo (dev uniquement)
```

## Vérifications faites

- `npx tsc --noEmit` et `npx expo lint` : aucune erreur.
- Parcours complets (médecin et patient) testés dans l’aperçu web contre l’API de démo, sans erreur dans la console.

## Limites connues

- **Pas encore testé** contre le vrai Spring + MySQL, ni sur un iPhone ou un Android physique.
- **Notifications :** pas de push, le backend n’a pas de route pour les jetons push. L’application interroge
  (« polling ») le centre de notifications et les messages.
- **Pièces jointes :** photo uniquement. L’enregistrement audio est prévu ensuite (`expo-audio`).
  Une photo envoyée passe par la route imagerie existante ; le serveur peut la traiter, mais le mobile n’affiche aucun résultat.
- **Langue :** interface en français uniquement pour l’instant.
- Prototype de recherche, données synthétiques : ce n’est pas un dispositif médical.
